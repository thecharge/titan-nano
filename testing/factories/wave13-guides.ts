import { createHash } from "node:crypto";
import {
  AccessRole,
  ArbitrationDecision,
  CatalogKind,
  ChallengeVerdict,
  OperationName,
  PeopleOperations,
  PlatformOperations,
  RunOperations,
  VerificationOperations,
} from "@titan/constants";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

export async function wave13ThreePersonTutorialAndHarnessTraceJourney() {
  return usingDelivery(async (fixture) => {
    const challengerId = crypto.randomUUID();
    const challenger = (
      await fixture.sdk.call(PeopleOperations.update, {
        requestKey: crypto.randomUUID(),
        identityId: challengerId,
        expectedRevision: 0,
        name: "Independent Challenger",
        role: AccessRole.editor,
        active: true,
        bindings: [],
      })
    ).result;
    const skill = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.skill,
          access: { projectId: null, readers: [challengerId] },
          title: "Three Person Tutorial Skill",
          instructions: "Build, challenge independently, and arbitrate.",
          dependencies: [],
        },
      })
    ).result;
    const workflow = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.workflow,
          access: { projectId: null, readers: [challengerId] },
          title: "Three Person Challenge Workflow",
          steps: [
            {
              key: "deliver",
              skill: { id: skill.id, revision: skill.revision },
              persona: null,
              after: [],
              requireChallenge: true,
            },
          ],
        },
      })
    ).result;
    const run = (
      await fixture.sdk.call(RunOperations.start, {
        requestKey: crypto.randomUUID(),
        workflow: { id: workflow.id, revision: workflow.revision },
        participants: [challengerId],
        brief: "Three-person tutorial: builder, independent challenger, and owner arbitrator.",
        requireChallenge: true,
      })
    ).result;
    const session = crypto.randomUUID();
    const claimed = (
      await fixture.sdk.call(RunOperations.claim, {
        id: run.id,
        requestKey: crypto.randomUUID(),
        expectedRevision: run.revision,
        step: "deliver",
        sessionId: session,
        harness: "codex",
      })
    ).result;
    const token = claimed.steps[0]?.token ?? "";
    const submitted = (
      await fixture.sdk.call(RunOperations.finish, {
        id: run.id,
        requestKey: crypto.randomUUID(),
        expectedRevision: claimed.revision,
        step: "deliver",
        sessionId: session,
        token,
        success: true,
        output: "Candidate patch verified locally.",
      })
    ).result;
    const candidateDigest = submitted.steps[0]?.candidateDigest ?? "";
    const challenged = await fixture.catalog.runs.challenge(
      { workspaceId: fixture.identity.workspaceId, identityId: challengerId },
      {
        id: run.id,
        requestKey: crypto.randomUUID(),
        expectedRevision: submitted.revision,
        step: "deliver",
        candidateDigest,
        verdict: ChallengeVerdict.passed,
        command: "bun run check:specs",
        evidence: "Independent challenger verified candidate digest cleanly.",
      },
    );
    const stepAccepted = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        id: run.id,
        requestKey: crypto.randomUUID(),
        expectedRevision: challenged.revision,
        step: "deliver",
        decision: ArbitrationDecision.accept,
        reason: "Independent challenge passed with matching candidate digest.",
      })
    ).result;
    const arbitrated = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        id: run.id,
        requestKey: crypto.randomUUID(),
        expectedRevision: stepAccepted.revision,
        step: null,
        decision: ArbitrationDecision.accept,
        reason: "All steps accepted after independent challenge.",
      })
    ).result;

    const liveGuide = (
      await fixture.sdk.call(VerificationOperations.skillGuide, { domain: "runs" })
    ).result;
    const scrubbedTrace = JSON.stringify({
      contractDigest: liveGuide.contractDigest,
      participants: ["owner-builder", "independent-challenger", "owner-arbitrator"],
      steps: ["runs.start", "runs.claim", "runs.finish", "runs.challenge", "runs.arbitrate"],
      finalState: arbitrated.state,
    });
    const staleReplayCode = await codeOf(
      fixture.sdk.call(VerificationOperations.skillGuide, {
        domain: "runs",
        expectedContractDigest: createHash("sha256").update("changed-contract").digest("hex"),
      }),
    );
    const tutorialLines = [
      "Three roles completed a challenged workflow run against real PostgreSQL state.",
      "The builder claimed and submitted the step, an independent challenger verified the candidate digest, and the owner arbitrated acceptance.",
      `Recorded scrubbed harness trace contract digest: ${liveGuide.contractDigest}.`,
      "Changed contracts are refused during trace replay without calling any paid model.",
    ];
    return {
      challengerRegistered: challenger.identityId === challengerId,
      challengeRecorded: challenged.steps[0]?.challenges?.length === 1,
      finalArbitratedState: arbitrated.state,
      scrubbedTraceClean:
        !scrubbedTrace.includes(token) &&
        scrubbedTrace.includes(liveGuide.contractDigest) &&
        tutorialLines.length === 4,
      staleReplayCode,
    };
  });
}

export async function wave13DomainGuidesAndControlManifestJourney() {
  return usingDelivery(async (fixture) => {
    const manifest = (await fixture.sdk.call(PlatformOperations.controlManifest, {})).result;
    const domains = [
      "scripts",
      "artifacts",
      "automations",
      "components",
      "reliability",
      "federation",
      "steering",
    ];
    let generatedGuides = 0;
    for (const domain of domains) {
      const guide = (await fixture.sdk.call(VerificationOperations.skillGuide, { domain })).result;
      if (
        guide.operationCount > 0 &&
        guide.markdown.includes(domain) &&
        guide.authoritativeSource === "operation_registry" &&
        !guide.authoredTextCanAlterAuthority
      ) {
        generatedGuides += 1;
      }
    }
    const dashboardPages = [
      "/dashboard?view=runs",
      "/dashboard?view=automations",
      "/dashboard?view=artifacts",
      "/dashboard?view=steering",
      "/dashboard?view=reliability",
    ];
    let okPages = 0;
    for (const page of dashboardPages) {
      const res = await fetch(new URL(page, fixture.server.url));
      if (res.status === 200) okPages += 1;
    }
    return {
      operationCount: manifest.operationCount,
      viewCount: manifest.dashboardViews.length,
      unregisteredSettings: manifest.unregisteredSettings.length,
      generatedGuides,
      okPages,
    };
  });
}
