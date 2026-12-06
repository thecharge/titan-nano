import { createHash } from "node:crypto";
import { mkdtemp, rm, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  ArtifactOperations,
  ArtifactTransferOperations,
  DemandOperations,
  KnowledgeScope,
  ReleaseStage,
  S3Provider,
} from "@titan/constants";
import type { TitanClient } from "@titan/sdk";
import { ArtifactUploadStartResultSchema, type Database, DemandResultSchema } from "@titan/types";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function startMockS3(mode: string) {
  const objects = new Map<string, Buffer>();
  return Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const key = new URL(request.url).pathname;
      if (request.method === "PUT") {
        if (mode === "put-fail") return new Response(null, { status: 500 });
        const body = Buffer.from(await request.arrayBuffer());
        objects.set(key, body);
        return new Response(null, { status: 200 });
      }
      if (request.method === "HEAD") {
        const body = objects.get(key);
        if (!body) return new Response(null, { status: 404 });
        const etag = mode === "bad-etag" ? "wrong-etag" : sha256(body);
        return new Response(null, { status: 200, headers: { etag } });
      }
      if (request.method === "GET") {
        const body = objects.get(key);
        if (!body) return new Response(null, { status: 404 });
        if (mode === "bad-range") return new Response(new Uint8Array(body), { status: 200 });
        return new Response(new Uint8Array(body.subarray(0, 5)), { status: 206 });
      }
      if (request.method === "DELETE") {
        if (mode === "del-fail") return new Response(null, { status: 500 });
        objects.delete(key);
        return new Response(null, { status: 204 });
      }
      return new Response(null, { status: 405 });
    },
  });
}

async function artifactEdgeErrors(
  sdk: TitanClient,
  rootId: string,
  startKey: string,
  content: Buffer,
  checksum: string,
) {
  const missingComplete = await codeOf(
    sdk.call(ArtifactTransferOperations.uploadComplete, {
      requestKey: crypto.randomUUID(),
      uploadId: crypto.randomUUID(),
      dataBase64: content.toString("base64"),
    }),
  );
  const missingCancel = await codeOf(
    sdk.call(ArtifactTransferOperations.uploadCancel, {
      requestKey: crypto.randomUUID(),
      uploadId: crypto.randomUUID(),
    }),
  );
  const startDigestConflict = await codeOf(
    sdk.call(ArtifactTransferOperations.uploadStart, {
      requestKey: startKey,
      rootId,
      name: "other.txt",
      mediaType: "text/plain",
      expectedBytes: content.length,
      expectedChecksum: checksum,
    }),
  );
  const smallQuota = (
    await sdk.call(ArtifactTransferOperations.uploadStart, {
      requestKey: crypto.randomUUID(),
      rootId,
      name: "small-quota.txt",
      mediaType: "text/plain",
      expectedBytes: 5,
      expectedChecksum: sha256(Buffer.from("hello")),
      quotaBytes: 5,
    })
  ).result;
  const overQuotaComplete = await codeOf(
    sdk.call(ArtifactTransferOperations.uploadComplete, {
      requestKey: crypto.randomUUID(),
      uploadId: smallQuota.uploadId,
      dataBase64: Buffer.from("longer-than-five", "utf8").toString("base64"),
    }),
  );
  return { missingComplete, missingCancel, startDigestConflict, overQuotaComplete };
}

async function artifactRecoveryCheck(
  sdk: TitanClient,
  database: Database,
  workspaceId: string,
  rootId: string,
  dir: string,
  completedId: string,
  checksum: string,
) {
  const interrupted = (
    await sdk.call(ArtifactTransferOperations.uploadStart, {
      requestKey: crypto.randomUUID(),
      rootId,
      name: "interrupted.txt",
      mediaType: "text/plain",
      expectedBytes: 5,
      expectedChecksum: sha256(Buffer.from("hello")),
    })
  ).result;
  const lostSession = (
    await sdk.call(ArtifactTransferOperations.uploadStart, {
      requestKey: crypto.randomUUID(),
      rootId,
      name: "lost-bytes.txt",
      mediaType: "text/plain",
      expectedBytes: 5,
      expectedChecksum: sha256(Buffer.from("hello")),
    })
  ).result;
  const lostArt = (
    await sdk.call(ArtifactTransferOperations.uploadComplete, {
      requestKey: crypto.randomUUID(),
      uploadId: lostSession.uploadId,
      dataBase64: Buffer.from("hello").toString("base64"),
    })
  ).result;
  await unlink(join(dir, lostSession.objectKey));
  await database.unsafe(
    "UPDATE titan_artifact SET state='deleting' WHERE workspace_id=$1 AND id=$2",
    [workspaceId, lostArt.id],
  );
  const recKey = crypto.randomUUID();
  const recArgs = {
    requestKey: recKey,
    backupManifest: [
      { artifactId: completedId, revision: 1, checksum },
      { artifactId: crypto.randomUUID(), revision: 1, checksum },
    ],
  };
  const recovered = (await sdk.call(ArtifactTransferOperations.recover, recArgs)).result;
  const recReplay = (await sdk.call(ArtifactTransferOperations.recover, recArgs)).result;
  const missingSession = (
    await sdk.call(ArtifactTransferOperations.uploadStart, {
      requestKey: crypto.randomUUID(),
      rootId,
      name: "missing-disk.txt",
      mediaType: "text/plain",
      expectedBytes: 5,
      expectedChecksum: sha256(Buffer.from("hello")),
    })
  ).result;
  const missingArt = (
    await sdk.call(ArtifactTransferOperations.uploadComplete, {
      requestKey: crypto.randomUUID(),
      uploadId: missingSession.uploadId,
      dataBase64: Buffer.from("hello").toString("base64"),
    })
  ).result;
  await unlink(join(dir, missingSession.objectKey));
  const diskLoss = (
    await sdk.call(ArtifactTransferOperations.recover, {
      requestKey: crypto.randomUUID(),
      backupManifest: [
        { artifactId: missingArt.id, revision: 1, checksum: sha256(Buffer.from("hello")) },
      ],
    })
  ).result;
  return {
    recoveredFailedUploads: recovered.failedUploads.includes(interrupted.uploadId),
    recoveredCleanedDeletions: recovered.cleanedDeletions.includes(lostArt.id),
    recoveredMissingCount: recovered.missingObjects.length,
    diskLossDetected: diskLoss.missingObjects.includes(missingArt.id),
    recReplaySame: recReplay.failedUploads.length === recovered.failedUploads.length,
  };
}

export async function artifactTransferLifecycleJourney() {
  const dir = await mkdtemp(join(tmpdir(), "titan-artifacts-batch5-"));
  try {
    return await usingDelivery(async (fixture) => {
      const root = (
        await fixture.sdk.call(ArtifactOperations.registerRoot, {
          requestKey: crypto.randomUUID(),
          scope: KnowledgeScope.user,
          ownerId: fixture.identity.identityId,
          projectId: null,
          location: dir,
        })
      ).result;
      const content = Buffer.from("Hello Titan v2 verified artifact payload!", "utf8");
      const checksum = sha256(content);
      const overQuota = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.uploadStart, {
          requestKey: crypto.randomUUID(),
          rootId: root.id,
          name: "too-big.bin",
          mediaType: "application/octet-stream",
          expectedBytes: 100,
          expectedChecksum: checksum,
          quotaBytes: 10,
        }),
      );
      const startKey = crypto.randomUUID();
      const startArgs = {
        requestKey: startKey,
        rootId: root.id,
        name: "release-notes.txt",
        mediaType: "text/plain",
        expectedBytes: content.length,
        expectedChecksum: checksum,
        tags: ["release"],
        metadata: { run: "r1" },
      };
      const startReply = await fixture.client.callTool({
        name: "artifacts_upload_start",
        arguments: startArgs,
      });
      const session = ArtifactUploadStartResultSchema.parse(startReply.structuredContent).result;
      const startReplay = (
        await fixture.sdk.call(ArtifactTransferOperations.uploadStart, startArgs)
      ).result;
      const badChecksum = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.uploadComplete, {
          requestKey: crypto.randomUUID(),
          uploadId: session.uploadId,
          dataBase64: Buffer.from("corrupted bytes", "utf8").toString("base64"),
        }),
      );
      const completeKey = crypto.randomUUID();
      const completeArgs = {
        requestKey: completeKey,
        uploadId: session.uploadId,
        dataBase64: content.toString("base64"),
      };
      const completed = (
        await fixture.sdk.call(ArtifactTransferOperations.uploadComplete, completeArgs)
      ).result;
      const completeReplay = (
        await fixture.sdk.call(ArtifactTransferOperations.uploadComplete, completeArgs)
      ).result;
      const closedComplete = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.uploadComplete, {
          requestKey: crypto.randomUUID(),
          uploadId: session.uploadId,
          dataBase64: content.toString("base64"),
        }),
      );
      const rangeFull = (
        await fixture.sdk.call(ArtifactTransferOperations.downloadRange, {
          id: completed.id,
          revision: 1,
          start: 0,
          end: 4,
        })
      ).result;
      const rangeNotMod = (
        await fixture.sdk.call(ArtifactTransferOperations.downloadRange, {
          id: completed.id,
          revision: 1,
          ifNoneMatch: checksum,
        })
      ).result;
      const rangeBad = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.downloadRange, {
          id: completed.id,
          revision: 1,
          start: 500,
          end: 600,
        }),
      );
      const foreignDownload = await codeOf(
        fixture.outsiderSdk.call(ArtifactTransferOperations.downloadRange, {
          id: completed.id,
          revision: 1,
        }),
      );
      const metaKey = crypto.randomUUID();
      const metaArgs = {
        requestKey: metaKey,
        id: completed.id,
        name: "release-notes-v2.txt",
        tags: ["release", "verified"],
        metadata: { run: "r2" },
      };
      const updated = (await fixture.sdk.call(ArtifactTransferOperations.updateMetadata, metaArgs))
        .result;
      const metaReplay = (
        await fixture.sdk.call(ArtifactTransferOperations.updateMetadata, metaArgs)
      ).result;
      const foreignMeta = await codeOf(
        fixture.outsiderSdk.call(ArtifactTransferOperations.updateMetadata, {
          ...metaArgs,
          requestKey: crypto.randomUUID(),
        }),
      );
      const cancelSession = (
        await fixture.sdk.call(ArtifactTransferOperations.uploadStart, {
          requestKey: crypto.randomUUID(),
          rootId: root.id,
          name: "cancelled.txt",
          mediaType: "text/plain",
          expectedBytes: 5,
          expectedChecksum: sha256(Buffer.from("hello")),
        })
      ).result;
      const cancelKey = crypto.randomUUID();
      const cancelled = (
        await fixture.sdk.call(ArtifactTransferOperations.uploadCancel, {
          requestKey: cancelKey,
          uploadId: cancelSession.uploadId,
        })
      ).result;
      const cancelReplay = (
        await fixture.sdk.call(ArtifactTransferOperations.uploadCancel, {
          requestKey: cancelKey,
          uploadId: cancelSession.uploadId,
        })
      ).result;
      const cancelAgain = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.uploadCancel, {
          requestKey: crypto.randomUUID(),
          uploadId: cancelSession.uploadId,
        }),
      );
      const edges = await artifactEdgeErrors(fixture.sdk, root.id, startKey, content, checksum);
      const recovery = await artifactRecoveryCheck(
        fixture.sdk,
        fixture.database,
        fixture.identity.workspaceId,
        root.id,
        dir,
        completed.id,
        checksum,
      );
      const delKey = crypto.randomUUID();
      const deleted = (
        await fixture.sdk.call(ArtifactTransferOperations.remove, {
          requestKey: delKey,
          id: completed.id,
        })
      ).result;
      const delReplay = (
        await fixture.sdk.call(ArtifactTransferOperations.remove, {
          requestKey: delKey,
          id: completed.id,
        })
      ).result;
      const delAgain = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.remove, {
          requestKey: crypto.randomUUID(),
          id: completed.id,
        }),
      );
      return {
        overQuota,
        startReplaySame: startReplay.uploadId === session.uploadId,
        badChecksum,
        ...edges,
        completedState: completed.state,
        completeReplaySame: completeReplay.id === completed.id,
        closedComplete,
        rangeSlice: Buffer.from(rangeFull.dataBase64, "base64").toString("utf8"),
        rangeNotModified: rangeNotMod.notModified,
        rangeBad,
        foreignDownload,
        updatedName: updated.name,
        metaReplaySame: metaReplay.name === updated.name,
        foreignMeta,
        cancelledState: cancelled.state,
        cancelReplaySame: cancelReplay.state === cancelled.state,
        cancelAgain,
        ...recovery,
        deletedState: deleted.state,
        delReplaySame: delReplay.state === deleted.state,
        delAgain,
      };
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function s3AdapterContractJourney() {
  const okServer = startMockS3("ok");
  const badEtagServer = startMockS3("bad-etag");
  const badRangeServer = startMockS3("bad-range");
  const putFailServer = startMockS3("put-fail");
  const delFailServer = startMockS3("del-fail");
  try {
    return await usingDelivery(async (fixture) => {
      const minioOk = (
        await fixture.sdk.call(ArtifactTransferOperations.s3Check, {
          provider: S3Provider.minio,
          endpoint: okServer.url.origin,
          bucket: "titan-artifacts",
        })
      ).result;
      const rustFsOk = (
        await fixture.sdk.call(ArtifactTransferOperations.s3Check, {
          provider: S3Provider.rustFs,
          endpoint: okServer.url.origin,
          bucket: "titan-artifacts",
        })
      ).result;
      const badEtag = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.s3Check, {
          provider: S3Provider.s3,
          endpoint: badEtagServer.url.origin,
          bucket: "titan-artifacts",
        }),
      );
      const badRange = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.s3Check, {
          provider: S3Provider.s3,
          endpoint: badRangeServer.url.origin,
          bucket: "titan-artifacts",
        }),
      );
      const putFail = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.s3Check, {
          provider: S3Provider.s3,
          endpoint: putFailServer.url.origin,
          bucket: "titan-artifacts",
        }),
      );
      const delFail = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.s3Check, {
          provider: S3Provider.s3,
          endpoint: delFailServer.url.origin,
          bucket: "titan-artifacts",
        }),
      );
      const unsafeEndpoint = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.s3Check, {
          provider: S3Provider.s3,
          endpoint: "http://remote.invalid",
          bucket: "titan-artifacts",
        }),
      );
      const badUrl = await codeOf(
        fixture.sdk.call(ArtifactTransferOperations.s3Check, {
          provider: S3Provider.s3,
          endpoint: "not-a-url",
          bucket: "titan-artifacts",
        }),
      );
      return {
        minioVerified: minioOk.verified && minioOk.supportsRange && minioOk.checksumVerified,
        rustFsVerified: rustFsOk.verified,
        badEtag,
        badRange,
        putFail,
        delFail,
        unsafeEndpoint,
        badUrl,
      };
    });
  } finally {
    await okServer.stop(true);
    await badEtagServer.stop(true);
    await badRangeServer.stop(true);
    await putFailServer.stop(true);
    await delFailServer.stop(true);
  }
}

export async function plannedDemandsAndDeliveryPacketJourney() {
  return usingDelivery(async (fixture) => {
    const createKey = crypto.randomUUID();
    const createArgs = {
      requestKey: createKey,
      title: "Deliver v2 artifact pipeline",
      goal: "Build and independently falsify upload and range streaming",
      budgetLimit: 10,
      participants: [fixture.peer.identityId],
      turns: [
        { key: "build", personaDuty: "Builder", evidenceGates: ["unit-pass"], budgetCost: 4 },
        {
          key: "challenge",
          personaDuty: "Challenger",
          after: ["build"],
          evidenceGates: ["falsification-pass"],
          budgetCost: 4,
        },
      ],
    };
    const createdReply = await fixture.client.callTool({
      name: "demands_create",
      arguments: createArgs,
    });
    const demand = DemandResultSchema.parse(createdReply.structuredContent).result;
    const createReplay = (await fixture.sdk.call(DemandOperations.create, createArgs)).result;
    const duplicateTurn = await codeOf(
      fixture.sdk.call(DemandOperations.create, {
        ...createArgs,
        requestKey: crypto.randomUUID(),
        turns: [
          { key: "dup", personaDuty: "A" },
          { key: "dup", personaDuty: "B" },
        ],
      }),
    );
    const badDep = await codeOf(
      fixture.sdk.call(DemandOperations.create, {
        ...createArgs,
        requestKey: crypto.randomUUID(),
        turns: [{ key: "self", personaDuty: "A", after: ["self"] }],
      }),
    );
    const unplanned = await codeOf(
      fixture.sdk.call(DemandOperations.dispatch, {
        id: demand.id,
        expectedRevision: demand.revision,
        requestKey: crypto.randomUUID(),
        turnKey: "unplanned",
      }),
    );
    const earlyChallenge = await codeOf(
      fixture.sdk.call(DemandOperations.dispatch, {
        id: demand.id,
        expectedRevision: demand.revision,
        requestKey: crypto.randomUUID(),
        turnKey: "challenge",
      }),
    );
    const outsiderDispatch = await codeOf(
      fixture.outsiderSdk.call(DemandOperations.dispatch, {
        id: demand.id,
        expectedRevision: demand.revision,
        requestKey: crypto.randomUUID(),
        turnKey: "build",
      }),
    );
    const buildKey = crypto.randomUUID();
    const buildArgs = {
      id: demand.id,
      expectedRevision: demand.revision,
      requestKey: buildKey,
      turnKey: "build",
      markComplete: true,
    };
    const afterBuild = (await fixture.sdk.call(DemandOperations.dispatch, buildArgs)).result;
    const buildReplay = (await fixture.sdk.call(DemandOperations.dispatch, buildArgs)).result;
    const afterChallenge = (
      await fixture.peerSdk.call(DemandOperations.dispatch, {
        id: demand.id,
        expectedRevision: afterBuild.revision,
        requestKey: crypto.randomUUID(),
        turnKey: "challenge",
        markComplete: true,
      })
    ).result;
    const digestHex = sha256(Buffer.from("candidate-v2"));
    const incompletePacket = await codeOf(
      fixture.sdk.call(DemandOperations.packet, {
        id: demand.id,
        expectedRevision: afterChallenge.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: digestHex,
        passedChecks: ["unit-pass"],
        challengerActorId: fixture.peer.identityId,
        builderActorId: fixture.identity.identityId,
        evidenceLinks: ["evidence://1"],
      }),
    );
    const selfChallengePacket = await codeOf(
      fixture.sdk.call(DemandOperations.packet, {
        id: demand.id,
        expectedRevision: afterChallenge.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: digestHex,
        passedChecks: ["unit-pass", "falsification-pass"],
        challengerActorId: fixture.identity.identityId,
        builderActorId: fixture.identity.identityId,
        evidenceLinks: ["evidence://1"],
      }),
    );
    const rev = async () =>
      (await fixture.sdk.call(DemandOperations.read, { id: demand.id })).result.revision;
    const packetKey = crypto.randomUUID();
    const packetArgs = {
      id: demand.id,
      expectedRevision: await rev(),
      requestKey: packetKey,
      candidateDigest: digestHex,
      passedChecks: ["unit-pass", "falsification-pass"],
      challengerActorId: fixture.peer.identityId,
      builderActorId: fixture.identity.identityId,
      evidenceLinks: ["evidence://unit", "evidence://challenge"],
    };
    const accepted = (await fixture.sdk.call(DemandOperations.packet, packetArgs)).result;
    const packetReplay = (await fixture.sdk.call(DemandOperations.packet, packetArgs)).result;
    const releasePendingBlocked = await codeOf(
      fixture.sdk.call(DemandOperations.release, {
        id: demand.id,
        expectedRevision: accepted.revision,
        requestKey: crypto.randomUUID(),
        stage: ReleaseStage.pending,
        releaseAuthorityGranted: true,
      }),
    );
    const releaseNoAuth = await codeOf(
      fixture.sdk.call(DemandOperations.release, {
        id: demand.id,
        expectedRevision: accepted.revision,
        requestKey: crypto.randomUUID(),
        stage: ReleaseStage.deployed,
        releaseAuthorityGranted: false,
      }),
    );
    const releasePeerDenied = await codeOf(
      fixture.peerSdk.call(DemandOperations.release, {
        id: demand.id,
        expectedRevision: await rev(),
        requestKey: crypto.randomUUID(),
        stage: ReleaseStage.deployed,
        releaseAuthorityGranted: true,
      }),
    );
    const pubKey = crypto.randomUUID();
    const pubArgs = {
      id: demand.id,
      expectedRevision: await rev(),
      requestKey: pubKey,
      stage: ReleaseStage.deployed,
      releaseAuthorityGranted: true,
    };
    const published = (await fixture.sdk.call(DemandOperations.release, pubArgs)).result;
    const pubReplay = (await fixture.sdk.call(DemandOperations.release, pubArgs)).result;
    const verified = (
      await fixture.sdk.call(DemandOperations.release, {
        id: demand.id,
        expectedRevision: published.revision,
        requestKey: crypto.randomUUID(),
        stage: ReleaseStage.verified,
        releaseAuthorityGranted: true,
      })
    ).result;
    const readBack = (await fixture.sdk.call(DemandOperations.read, { id: demand.id })).result;
    const listed = (await fixture.sdk.call(DemandOperations.list, {})).result;
    const missingRead = await codeOf(
      fixture.sdk.call(DemandOperations.read, { id: crypto.randomUUID() }),
    );
    const digestConflict = await codeOf(
      fixture.sdk.call(DemandOperations.create, { ...createArgs, title: "Changed" }),
    );
    return {
      createReplaySame: createReplay.id === demand.id,
      duplicateTurn,
      badDep,
      unplanned,
      earlyChallenge,
      outsiderDispatch,
      buildReplaySame: buildReplay.revision === afterBuild.revision,
      budgetSpent: afterChallenge.budgetSpent,
      incompletePacket,
      selfChallengePacket,
      acceptedAwaitsRelease:
        accepted.state === "accepted" &&
        accepted.packet?.acceptanceStage === "approved" &&
        accepted.packet?.publicationStage === "pending",
      packetReplaySame: packetReplay.revision === accepted.revision,
      releasePendingBlocked,
      releaseNoAuth,
      releasePeerDenied,
      publishedState: published.state,
      pubReplaySame: pubReplay.revision === published.revision,
      verifiedState: verified.state,
      deployedStage: verified.packet?.deployedStage,
      readMatches: readBack.revision === verified.revision,
      listedCount: listed.length,
      missingRead,
      digestConflict,
    };
  });
}
