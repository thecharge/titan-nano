import { createHash } from "node:crypto";
import {
  CatalogKind,
  Component,
  ComponentRecoveryAction,
  ComponentRuntimeOperations,
  DemandOperations,
  KnowledgeScope,
  OperationName,
  ReleaseStage,
  ScriptExecutionOperations,
  SpaceOperations,
  SpecOperations,
} from "@titan/constants";
import { ComponentJobResultSchema } from "@titan/types";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function startMockApi() {
  let calls = 0;
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      calls++;
      const route = request.headers.get("x-titan-route") ?? "";
      const body = await request.text();
      if (route === "fail_route") return new Response("downstream-500", { status: 500 });
      return new Response(JSON.stringify({ route, body, calls }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    },
  });
  return { server, callCount: () => calls };
}

export async function componentRoutingAndFaultIsolationJourney() {
  const api = startMockApi();
  try {
    return await usingDelivery(async (fixture) => {
      const apiComp = (
        await fixture.sdk.call(OperationName.create, {
          requestKey: crypto.randomUUID(),
          content: {
            kind: Component.kind,
            schemaVersion: 1,
            title: "Mock API Adapter",
            instructions: "Routes API calls",
            connection: {
              type: Component.api,
              endpoint: api.server.url.origin,
              command: "",
              args: [],
              language: "",
              code: "",
              timeoutMs: 3000,
              concurrency: 2,
            },
            settings: [{ key: "api_key", value: "", secretRef: crypto.randomUUID() }],
            routes: [
              { key: "ok_route", target: "/ok", description: "Succeeds" },
              { key: "fail_route", target: "/fail", description: "Fails" },
            ],
          },
        })
      ).result;
      const scriptComp = (
        await fixture.sdk.call(OperationName.create, {
          requestKey: crypto.randomUUID(),
          content: {
            kind: Component.kind,
            schemaVersion: 1,
            title: "Unrelated Script Component",
            instructions: "Echo payload",
            connection: {
              type: Component.script,
              endpoint: "",
              command: "",
              args: [],
              language: "python",
              code: "import sys; print('SCRIPT:' + sys.stdin.read().strip())",
              timeoutMs: 3000,
              concurrency: 1,
            },
            settings: [],
            routes: [{ key: "run_script", target: "main", description: "Run python" }],
          },
        })
      ).result;
      const stdioComp = (
        await fixture.sdk.call(OperationName.create, {
          requestKey: crypto.randomUUID(),
          content: {
            kind: Component.kind,
            schemaVersion: 1,
            title: "Local MCP Stdio",
            instructions: "Stdio placeholder",
            connection: {
              type: Component.mcpStdio,
              endpoint: "",
              command: "echo",
              args: ["hi"],
              language: "",
              code: "",
              timeoutMs: 1000,
              concurrency: 1,
            },
            settings: [],
            routes: [{ key: "ping", target: "ping", description: "Ping" }],
          },
        })
      ).result;
      const skillItem = (
        await fixture.sdk.call(OperationName.create, {
          requestKey: crypto.randomUUID(),
          content: {
            kind: CatalogKind.skill,
            title: "Not a component",
            instructions: "Skill",
            dependencies: [],
          },
        })
      ).result;
      const discovered = (
        await fixture.sdk.call(ComponentRuntimeOperations.discover, {
          componentId: apiComp.id,
          revision: apiComp.revision,
        })
      ).result;
      const notCompDiscover = await codeOf(
        fixture.sdk.call(ComponentRuntimeOperations.discover, {
          componentId: skillItem.id,
          revision: skillItem.revision,
        }),
      );
      const notCompInvoke = await codeOf(
        fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: skillItem.id,
          revision: skillItem.revision,
          routeKey: "ok_route",
        }),
      );
      const unknownRoute = await codeOf(
        fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: apiComp.id,
          revision: apiComp.revision,
          routeKey: "missing_route",
        }),
      );
      const invokeKey = crypto.randomUUID();
      const invokeArgs = {
        requestKey: invokeKey,
        componentId: apiComp.id,
        revision: apiComp.revision,
        routeKey: "ok_route",
        payload: '{"hello":"world"}',
      };
      const invokeReply = await fixture.client.callTool({
        name: "components_invoke",
        arguments: invokeArgs,
      });
      const okJob = ComponentJobResultSchema.parse(invokeReply.structuredContent).result;
      const replayJob = (await fixture.sdk.call(ComponentRuntimeOperations.invoke, invokeArgs))
        .result;
      const callsAfterReplay = api.callCount();
      const digestConflict = await codeOf(
        fixture.sdk.call(ComponentRuntimeOperations.invoke, { ...invokeArgs, payload: "{}" }),
      );
      const lostJob = (
        await fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: apiComp.id,
          revision: apiComp.revision,
          routeKey: "ok_route",
          simulateLostReply: true,
        })
      ).result;
      const outsiderRecover = await codeOf(
        fixture.outsiderSdk.call(ComponentRuntimeOperations.recover, {
          requestKey: crypto.randomUUID(),
          jobId: lostJob.id,
          expectedRevision: lostJob.revision,
          action: ComponentRecoveryAction.reconcile,
        }),
      );
      const recKey = crypto.randomUUID();
      const recArgs = {
        requestKey: recKey,
        jobId: lostJob.id,
        expectedRevision: lostJob.revision,
        action: ComponentRecoveryAction.reconcile,
        reconciledOutput: "confirmed-delivered",
      };
      const reconciled = (await fixture.sdk.call(ComponentRuntimeOperations.recover, recArgs))
        .result;
      const recReplay = (await fixture.sdk.call(ComponentRuntimeOperations.recover, recArgs))
        .result;
      const reconcileNonUncertain = await codeOf(
        fixture.sdk.call(ComponentRuntimeOperations.recover, {
          requestKey: crypto.randomUUID(),
          jobId: reconciled.id,
          expectedRevision: reconciled.revision,
          action: ComponentRecoveryAction.reconcile,
        }),
      );
      const fail1 = (
        await fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: apiComp.id,
          revision: apiComp.revision,
          routeKey: "fail_route",
        })
      ).result;
      const fail2 = (
        await fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: apiComp.id,
          revision: apiComp.revision,
          routeKey: "fail_route",
        })
      ).result;
      const circuitBlocked = await codeOf(
        fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: apiComp.id,
          revision: apiComp.revision,
          routeKey: "ok_route",
        }),
      );
      const unrelatedScriptJob = (
        await fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: scriptComp.id,
          revision: scriptComp.revision,
          routeKey: "run_script",
          payload: "isolated-ok",
        })
      ).result;
      const stdioFail = (
        await fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: stdioComp.id,
          revision: stdioComp.revision,
          routeKey: "ping",
        })
      ).result;
      const retried = (
        await fixture.sdk.call(ComponentRuntimeOperations.recover, {
          requestKey: crypto.randomUUID(),
          jobId: fail1.id,
          expectedRevision: fail1.revision,
          action: ComponentRecoveryAction.retry,
          reconciledOutput: "retried-ok",
        })
      ).result;
      const retryCompletedBlocked = await codeOf(
        fixture.sdk.call(ComponentRuntimeOperations.recover, {
          requestKey: crypto.randomUUID(),
          jobId: retried.id,
          expectedRevision: retried.revision,
          action: ComponentRecoveryAction.retry,
        }),
      );
      const cancelled = (
        await fixture.sdk.call(ComponentRuntimeOperations.recover, {
          requestKey: crypto.randomUUID(),
          jobId: fail2.id,
          expectedRevision: fail2.revision,
          action: ComponentRecoveryAction.cancel,
        })
      ).result;
      await fixture.sdk.call(ComponentRuntimeOperations.recover, {
        requestKey: crypto.randomUUID(),
        jobId: cancelled.id,
        expectedRevision: cancelled.revision,
        action: ComponentRecoveryAction.resetCircuit,
      });
      const afterReset = (
        await fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: apiComp.id,
          revision: apiComp.revision,
          routeKey: "ok_route",
          payload: "after-reset",
        })
      ).result;
      const deadComp = (
        await fixture.sdk.call(OperationName.create, {
          requestKey: crypto.randomUUID(),
          content: {
            kind: Component.kind,
            schemaVersion: 1,
            title: "Unreachable API",
            instructions: "Closed loopback port",
            connection: {
              type: Component.api,
              endpoint: "http://127.0.0.1:1",
              command: "",
              args: [],
              language: "",
              code: "",
              timeoutMs: 1000,
              concurrency: 1,
            },
            settings: [],
            routes: [{ key: "dead_route", target: "/dead", description: "Dead" }],
          },
        })
      ).result;
      const deadFail = (
        await fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: deadComp.id,
          revision: deadComp.revision,
          routeKey: "dead_route",
        })
      ).result;
      const staleRecover = await codeOf(
        fixture.sdk.call(ComponentRuntimeOperations.recover, {
          requestKey: crypto.randomUUID(),
          jobId: fail2.id,
          expectedRevision: 1,
          action: ComponentRecoveryAction.cancel,
        }),
      );
      const missingRecover = await codeOf(
        fixture.sdk.call(ComponentRuntimeOperations.recover, {
          requestKey: crypto.randomUUID(),
          jobId: crypto.randomUUID(),
          expectedRevision: 1,
          action: ComponentRecoveryAction.cancel,
        }),
      );
      const jobsList = (
        await fixture.sdk.call(ComponentRuntimeOperations.jobs, { componentId: apiComp.id })
      ).result;
      return {
        redactedSecretCount: discovered.redactedSecretCount,
        notCompDiscover,
        notCompInvoke,
        unknownRoute,
        okState: okJob.state,
        replaySame: replayJob.id === okJob.id,
        noDuplicateDispatch: callsAfterReplay === 1,
        digestConflict,
        lostState: lostJob.state,
        outsiderRecover,
        reconciledState: reconciled.state,
        recReplaySame: recReplay.revision === reconciled.revision,
        reconcileNonUncertain,
        circuitBlocked,
        unrelatedScriptOutput: unrelatedScriptJob.output?.trim(),
        stdioFailState: stdioFail.state,
        retriedAttempts: retried.attempts,
        retryCompletedBlocked,
        cancelledState: cancelled.state,
        afterResetState: afterReset.state,
        deadFailState: deadFail.state,
        staleRecover,
        missingRecover,
        jobsCount: jobsList.length,
      };
    });
  } finally {
    await api.server.stop(true);
  }
}

export async function legacyImportAndMultiplayerCsvJourney() {
  return usingDelivery(async (fixture) => {
    const batchKey = `legacy-${crypto.randomUUID()}`;
    const entryA = {
      entryKey: "legacy_skill_a",
      content: {
        kind: CatalogKind.skill,
        title: "Legacy CSV skill",
        instructions: "Validate CSV columns",
        dependencies: [],
      },
    };
    const entryB = {
      entryKey: "legacy_skill_b",
      content: {
        kind: CatalogKind.skill,
        title: "Legacy review skill",
        instructions: "Falsify CSV edge cases",
        dependencies: [],
      },
    };
    const previewNewer = (
      await fixture.sdk.call(ComponentRuntimeOperations.importPreview, {
        batchKey,
        storageVersion: 99,
        entries: [entryA],
      })
    ).result;
    const applyNewerBlocked = await codeOf(
      fixture.sdk.call(ComponentRuntimeOperations.importApply, {
        batchKey,
        storageVersion: 99,
        entries: [entryA],
      }),
    );
    const dupPreview = (
      await fixture.sdk.call(ComponentRuntimeOperations.importPreview, {
        batchKey,
        storageVersion: 2,
        entries: [entryA, entryA],
      })
    ).result;
    const dupApplyBlocked = await codeOf(
      fixture.sdk.call(ComponentRuntimeOperations.importApply, {
        batchKey,
        storageVersion: 2,
        entries: [entryA, entryA],
      }),
    );
    const firstApply = (
      await fixture.sdk.call(ComponentRuntimeOperations.importApply, {
        batchKey,
        storageVersion: 2,
        entries: [entryA],
      })
    ).result;
    const resumePreview = (
      await fixture.sdk.call(ComponentRuntimeOperations.importPreview, {
        batchKey,
        storageVersion: 2,
        entries: [entryA, entryB],
      })
    ).result;
    const resumeApply = (
      await fixture.sdk.call(ComponentRuntimeOperations.importApply, {
        batchKey,
        storageVersion: 2,
        entries: [entryA, entryB],
      })
    ).result;

    const spec = (
      await fixture.sdk.call(SpecOperations.create, {
        requestKey: crypto.randomUUID(),
        title: "Three-person CSV importer",
        summary: "Parse quoted CSV fields accurately with independent falsification",
        acceptanceCriteria: ["Quoted commas preserved", "Independent challenger signs off"],
      })
    ).result;
    await fixture.sdk.call(SpecOperations.transition, {
      id: spec.id,
      expectedRevision: spec.revision,
      requestKey: crypto.randomUUID(),
      action: "approve",
    });
    const demand = (
      await fixture.sdk.call(DemandOperations.create, {
        requestKey: crypto.randomUUID(),
        title: "CSV importer demand",
        goal: "Build and independently falsify quoted CSV importer",
        participants: [fixture.peer.identityId, fixture.outsider.identityId],
        turns: [
          { key: "build", personaDuty: "Builder", evidenceGates: ["csv-pass"], budgetCost: 2 },
          {
            key: "challenge",
            personaDuty: "Challenger",
            after: ["build"],
            evidenceGates: ["independent-pass"],
            budgetCost: 2,
          },
        ],
      })
    ).result;
    const privateNote = (
      await fixture.peerSdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.knowledge,
          title: "Builder private scratchpad",
          claim: "Do not expose draft heuristics to challenger.",
          scope: KnowledgeScope.user,
          ownerId: fixture.peer.identityId,
          projectId: null,
          sources: [],
          trust: "unassessed",
        },
      })
    ).result;
    const challengerBlockedPrivate = await codeOf(
      fixture.outsiderSdk.call(OperationName.get, { id: privateNote.id }),
    );
    const csvScript = (
      await fixture.peerSdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.script,
          schemaVersion: 1,
          title: "CSV importer v2",
          instructions: "Parse quoted CSV with stdlib csv",
          language: "python",
          code: "import csv, io, json, sys; rows = list(csv.DictReader(io.StringIO(sys.stdin.read()))); print(json.dumps(rows))",
        },
      })
    ).result;
    const csvRun = (
      await fixture.peerSdk.call(ScriptExecutionOperations.execute, {
        requestKey: crypto.randomUUID(),
        scriptId: csvScript.id,
        revision: csvScript.revision,
        stdinText: 'name,city\n"Ada, Lovelace","London"\n',
      })
    ).result;
    const d1 = (
      await fixture.peerSdk.call(DemandOperations.dispatch, {
        id: demand.id,
        expectedRevision: demand.revision,
        requestKey: crypto.randomUUID(),
        turnKey: "build",
        markComplete: true,
      })
    ).result;
    const d2 = (
      await fixture.outsiderSdk.call(DemandOperations.dispatch, {
        id: demand.id,
        expectedRevision: d1.revision,
        requestKey: crypto.randomUUID(),
        turnKey: "challenge",
        markComplete: true,
      })
    ).result;
    const board = (
      await fixture.sdk.call(SpaceOperations.boardCreate, {
        requestKey: crypto.randomUUID(),
        title: "CSV review board",
        members: [fixture.peer.identityId, fixture.outsider.identityId],
      })
    ).result;
    const b1 = (
      await fixture.peerSdk.call(SpaceOperations.boardUpdate, {
        id: board.id,
        expectedRevision: board.revision,
        requestKey: crypto.randomUUID(),
        kind: "hypothesis",
        content: "CSV parser handles quoted commas.",
      })
    ).result;
    const selfReview = (
      await fixture.peerSdk.call(SpaceOperations.boardUpdate, {
        id: board.id,
        expectedRevision: b1.revision,
        requestKey: crypto.randomUUID(),
        kind: "dispute",
        content: "Renamed self-check",
        personaLabel: "TotallyDifferentPersona",
        targetEntryId: b1.entries[0]?.id ?? null,
      })
    ).result;
    const independentReview = (
      await fixture.outsiderSdk.call(SpaceOperations.boardUpdate, {
        id: board.id,
        expectedRevision: selfReview.revision,
        requestKey: crypto.randomUUID(),
        kind: "challenge",
        content: "Independently verified quoted comma output hash.",
        targetEntryId: b1.entries[0]?.id ?? null,
      })
    ).result;
    const accepted = (
      await fixture.sdk.call(DemandOperations.packet, {
        id: demand.id,
        expectedRevision: d2.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: sha256(csvRun.stdout),
        passedChecks: ["csv-pass", "independent-pass"],
        builderActorId: fixture.peer.identityId,
        challengerActorId: fixture.outsider.identityId,
        evidenceLinks: [`board:${board.id}`, `exec:${csvRun.id}`],
      })
    ).result;
    const released = (
      await fixture.sdk.call(DemandOperations.release, {
        id: demand.id,
        expectedRevision: accepted.revision,
        requestKey: crypto.randomUUID(),
        stage: ReleaseStage.verified,
        releaseAuthorityGranted: true,
      })
    ).result;
    return {
      previewNewerCompatible: previewNewer.compatible,
      applyNewerBlocked,
      dupPreviewCount: dupPreview.duplicateKeys.length,
      dupApplyBlocked,
      firstImported: firstApply.importedCount,
      resumePreviewPending: resumePreview.pendingImport,
      resumeImported: resumeApply.importedCount,
      resumeSkipped: resumeApply.skippedCount,
      challengerBlockedPrivate,
      csvParsedName: JSON.parse(csvRun.stdout)[0]?.name,
      selfReviewIndependent: selfReview.entries[1]?.independentReview,
      peerReviewIndependent: independentReview.entries[2]?.independentReview,
      acceptedState: accepted.state,
      releasedState: released.state,
    };
  });
}
