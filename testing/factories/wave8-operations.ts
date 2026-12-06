import {
  AutomationActionKind,
  AutomationOperations,
  CatalogKind,
  ExtensionOperations,
  ExtensionProvider,
  FederationMode,
  FederationOperations,
  KnowledgeScope,
  OperationName,
  RunOperations,
  StepState,
  TrustState,
  UpgradeOperations,
} from "@titan/constants";
import { FederationNodeResultSchema } from "@titan/types";
import { selectOfflineTests } from "../../tooling/scripts/offline-selection.ts";
import { workspaceRoot } from "./commands.ts";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

export async function wave8WorkflowSchedulingAndOwnershipJourney() {
  return usingDelivery(async (fixture) => {
    const skill = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.skill,
          title: "Parallel Branch Skill",
          instructions: "Execute branch cleanly.",
          dependencies: [],
        },
      })
    ).result;
    const persona = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.persona,
          title: "Branch Owner Persona",
          objective: "Own branch delivery.",
          skills: [{ id: skill.id, revision: skill.revision }],
        },
      })
    ).result;
    const brokenBindingCode = await codeOf(
      fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.workflow,
          title: "Broken Workflow",
          steps: [
            {
              key: "bad_step",
              skill: { id: crypto.randomUUID(), revision: 1 },
              persona: null,
              after: [],
            },
          ],
        },
      }),
    );
    const workflow = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.workflow,
          title: "Parallel Join Workflow",
          steps: [
            {
              key: "branch_a",
              skill: { id: skill.id, revision: skill.revision },
              persona: { id: persona.id, revision: persona.revision },
              after: [],
            },
            {
              key: "branch_b",
              skill: { id: skill.id, revision: skill.revision },
              persona: { id: persona.id, revision: persona.revision },
              after: [],
            },
            {
              key: "join_step",
              skill: { id: skill.id, revision: skill.revision },
              persona: { id: persona.id, revision: persona.revision },
              after: ["branch_a", "branch_b"],
            },
          ],
        },
      })
    ).result;
    const started = (
      await fixture.sdk.call(RunOperations.start, {
        requestKey: crypto.randomUUID(),
        workflow: { id: workflow.id, revision: workflow.revision },
        brief: "Parallel Join Run",
      })
    ).result;
    const summary = await runParallelJoinAndOwnershipChecks(fixture, started.id, started.revision);
    return { brokenBindingCode, ...summary };
  });
}

async function runParallelJoinAndOwnershipChecks(
  fixture: Parameters<Parameters<typeof usingDelivery>[0]>[0],
  runId: string,
  initialRevision: number,
) {
  const sessionA = crypto.randomUUID();
  const sessionB = crypto.randomUUID();
  const sessionG = crypto.randomUUID();
  const claimA = (
    await fixture.sdk.call(RunOperations.claim, {
      id: runId,
      requestKey: crypto.randomUUID(),
      step: "branch_a",
      expectedRevision: initialRevision,
      sessionId: sessionA,
      harness: "codex",
    })
  ).result;
  const claimB = (
    await fixture.sdk.call(RunOperations.claim, {
      id: runId,
      requestKey: crypto.randomUUID(),
      step: "branch_b",
      expectedRevision: claimA.revision,
      sessionId: sessionB,
      harness: "claude",
    })
  ).result;
  const joinBlockedCode = await codeOf(
    fixture.sdk.call(RunOperations.claim, {
      id: runId,
      requestKey: crypto.randomUUID(),
      step: "join_step",
      expectedRevision: claimB.revision,
      sessionId: sessionG,
      harness: "antigravity",
    }),
  );
  const wrongTokenCode = await codeOf(
    fixture.sdk.call(RunOperations.finish, {
      id: runId,
      requestKey: crypto.randomUUID(),
      step: "branch_a",
      expectedRevision: claimB.revision,
      sessionId: sessionA,
      token: crypto.randomUUID(),
      success: true,
      output: "Forged token must fail",
    }),
  );
  const tokenA = claimB.steps.find((s) => s.key === "branch_a")?.token ?? "";
  const tokenB = claimB.steps.find((s) => s.key === "branch_b")?.token ?? "";
  const doneA = (
    await fixture.sdk.call(RunOperations.finish, {
      id: runId,
      requestKey: crypto.randomUUID(),
      step: "branch_a",
      expectedRevision: claimB.revision,
      sessionId: sessionA,
      token: tokenA,
      success: true,
      output: "Branch A done",
    })
  ).result;
  const doneB = (
    await fixture.sdk.call(RunOperations.finish, {
      id: runId,
      requestKey: crypto.randomUUID(),
      step: "branch_b",
      expectedRevision: doneA.revision,
      sessionId: sessionB,
      token: tokenB,
      success: true,
      output: "Branch B done",
    })
  ).result;
  const claimJoin = (
    await fixture.sdk.call(RunOperations.claim, {
      id: runId,
      requestKey: crypto.randomUUID(),
      step: "join_step",
      expectedRevision: doneB.revision,
      sessionId: sessionG,
      harness: "antigravity",
    })
  ).result;
  const tokenJoin = claimJoin.steps.find((s) => s.key === "join_step")?.token ?? "";
  const doneJoin = (
    await fixture.sdk.call(RunOperations.finish, {
      id: runId,
      requestKey: crypto.randomUUID(),
      step: "join_step",
      expectedRevision: claimJoin.revision,
      sessionId: sessionG,
      token: tokenJoin,
      success: true,
      output: "Joined both branches cleanly",
    })
  ).result;
  const runKb = (
    await fixture.sdk.call(OperationName.create, {
      requestKey: crypto.randomUUID(),
      content: {
        kind: CatalogKind.knowledge,
        title: "Run Learned Fact",
        claim: `Run ${runId} joined branches cleanly.`,
        scope: KnowledgeScope.user,
        ownerId: fixture.identity.identityId,
        projectId: null,
        sources: [],
        trust: TrustState.unassessed,
      },
    })
  ).result;
  return {
    joinBlockedCode,
    wrongTokenCode,
    finalState: doneJoin.state,
    allThreeStepsDone: doneJoin.steps.every((s) => s.state === StepState.reported),
    runKbRecorded: runKb.id.length === 36,
  };
}

export async function wave8FederationStorageAndAutomationBackupJourney() {
  return usingDelivery(async (fixture) => {
    const ext = (
      await fixture.sdk.call(ExtensionOperations.install, {
        requestKey: crypto.randomUUID(),
        namespace: "conformance_ext",
        version: "1.0.0",
        coreApiVersion: 1,
        provider: ExtensionProvider.github,
        capabilities: ["repo:read"],
        operations: ["conformance.ping"],
      })
    ).result;
    const selectedExtTests = await selectOfflineTests(workspaceRoot, [
      "testing/e2e/server/extensions-federation.test.ts",
    ]);
    const selectedCoreTests = await selectOfflineTests(workspaceRoot, ["testing/unit/policy"]);

    const traceId = "abcdef0123456789abcdef0123456789";
    const fedApiRes = await fetch(
      new URL(`/api/v1/${FederationOperations.join}`, fixture.server.url),
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          traceparent: `00-${traceId}-1122334455667788-01`,
        },
        body: JSON.stringify({
          requestKey: crypto.randomUUID(),
          orgId: "acme-wave8",
          name: "traced-coordinator",
          mode: FederationMode.hosted,
          isCoordinator: true,
        }),
      },
    );
    const fedNode = FederationNodeResultSchema.parse(await fedApiRes.json()).result;
    const fedMcpList = await fixture.client.callTool({
      name: "federation_list",
      arguments: {},
    });

    const auto = (
      await fixture.sdk.call(AutomationOperations.create, {
        requestKey: crypto.randomUUID(),
        title: "Backup Audited Automation",
        purpose: "Verify telemetry trail and disabled restored copies.",
        actionKind: AutomationActionKind.script,
        targetId: "script-audit-check",
        requiredTools: ["bun"],
        grants: ["audit:read"],
      })
    ).result;
    const restoredCopy = (
      await fixture.sdk.call(AutomationOperations.copy, {
        requestKey: crypto.randomUUID(),
        id: auto.id,
        title: "Restored Automation Copy",
      })
    ).result;
    const failedUpgradeCode = await codeOf(
      fixture.sdk.call(UpgradeOperations.run, {
        requestKey: crypto.randomUUID(),
        expectedRevision: 1,
        nextPhase: "migrated",
        reason: "Attempt migrate without backup",
      }),
    );
    const autoAfterFailedUpgrade = (
      await fixture.sdk.call(AutomationOperations.read, { id: auto.id })
    ).result;

    const artifactsDashboard = await fetch(
      new URL("/dashboard?view=artifacts", fixture.server.url),
    );
    await fixture.telemetry.flush();
    const rawTelemetry = await fixture.database.unsafe(
      "SELECT payload FROM titan_telemetry WHERE workspace_id=$1 ORDER BY sequence DESC LIMIT 30",
      [fixture.identity.workspaceId],
    );
    const telemetryJson = JSON.stringify(rawTelemetry);

    return {
      extNamespace: ext.namespace,
      scopedSelectorDistinguishesCore:
        selectedExtTests.length === 1 && selectedCoreTests.length > 1,
      fedApiStatus: fedApiRes.status,
      fedMcpSeesNode: JSON.stringify(fedMcpList.structuredContent).includes(fedNode.id),
      fedTracePropagated: telemetryJson.includes(traceId),
      restoredCopyStartsDisabled: !restoredCopy.enabled,
      failedUpgradeBlocked:
        failedUpgradeCode === "REVISION_CONFLICT" || failedUpgradeCode === "NOT_FOUND",
      autoPreservedAfterFailedUpgrade: autoAfterFailedUpgrade.id === auto.id,
      artifactsDashboardStatus: artifactsDashboard.status,
    };
  });
}
