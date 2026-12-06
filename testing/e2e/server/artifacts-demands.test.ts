import { expect, test } from "bun:test";
import { ArtifactState } from "@titan/constants";
import {
  artifactTransferLifecycleJourney,
  plannedDemandsAndDeliveryPacketJourney,
  s3AdapterContractJourney,
} from "../../factories/artifacts-demands.ts";

test("delivers bounded artifact uploads, checksum verification, range downloads, metadata edits, deletion, and recovery", async () => {
  expect(await artifactTransferLifecycleJourney()).toEqual({
    overQuota: "REVISION_CONFLICT",
    startReplaySame: true,
    badChecksum: "REVISION_CONFLICT",
    missingComplete: "NOT_FOUND",
    missingCancel: "NOT_FOUND",
    startDigestConflict: "REVISION_CONFLICT",
    overQuotaComplete: "REVISION_CONFLICT",
    completedState: ArtifactState.Ready,
    completeReplaySame: true,
    closedComplete: "REVISION_CONFLICT",
    rangeSlice: "Hello",
    rangeNotModified: true,
    rangeBad: "INVALID_INPUT",
    foreignDownload: "NOT_FOUND",
    updatedName: "release-notes-v2.txt",
    metaReplaySame: true,
    foreignMeta: "NOT_FOUND",
    cancelledState: "cancelled",
    cancelReplaySame: true,
    cancelAgain: "REVISION_CONFLICT",
    recoveredFailedUploads: true,
    recoveredCleanedDeletions: true,
    recoveredMissingCount: 1,
    diskLossDetected: true,
    recReplaySame: true,
    deletedState: ArtifactState.Deleted,
    delReplaySame: true,
    delAgain: "NOT_FOUND",
  });
});

test("verifies S3-compatible MinIO and RustFS adapters and refuses incomplete or unsafe endpoints", async () => {
  expect(await s3AdapterContractJourney()).toEqual({
    minioVerified: true,
    rustFsVerified: true,
    badEtag: "INVALID_INPUT",
    badRange: "INVALID_INPUT",
    putFail: "INVALID_INPUT",
    delFail: "INVALID_INPUT",
    unsafeEndpoint: "INVALID_INPUT",
    badUrl: "INVALID_INPUT",
  });
});

test("delivers planned demand turn graphs, delivery packets, independent challenge gates, and separate release authority", async () => {
  expect(await plannedDemandsAndDeliveryPacketJourney()).toEqual({
    createReplaySame: true,
    duplicateTurn: "REVISION_CONFLICT",
    badDep: "REVISION_CONFLICT",
    unplanned: "REVISION_CONFLICT",
    earlyChallenge: "REVISION_CONFLICT",
    outsiderDispatch: "ACCESS_DENIED",
    buildReplaySame: true,
    budgetSpent: 8,
    incompletePacket: "REVISION_CONFLICT",
    selfChallengePacket: "REVISION_CONFLICT",
    acceptedAwaitsRelease: true,
    packetReplaySame: true,
    releasePendingBlocked: "REVISION_CONFLICT",
    releaseNoAuth: "ACCESS_DENIED",
    releasePeerDenied: "ACCESS_DENIED",
    publishedState: "published",
    pubReplaySame: true,
    verifiedState: "verified",
    deployedStage: "verified",
    readMatches: true,
    listedCount: 1,
    missingRead: "NOT_FOUND",
    digestConflict: "REVISION_CONFLICT",
  });
});
