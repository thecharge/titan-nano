import { Catalog, CatalogError } from "@titan/catalog";
import { RunLimits, RunOperations, RunSql, RunState } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { serveLocal } from "@titan/server";
import { mapCapped } from "@titan/streams";
import { type RunRecord, RunResultSchema } from "@titan/types";
import { FixtureDatabase, skill } from "./catalog.ts";
import { closeFixtureResources } from "./fixture-cleanup.ts";
import { mcpClient, serverFixture } from "./server.ts";

async function challengedFixture() {
  const fixture = await serverFixture();
  const peer = { ...fixture.identity, identityId: crypto.randomUUID() };
  await fixture.database.unsafe(FixtureDatabase.membership, [
    peer.workspaceId,
    peer.identityId,
    "editor",
  ]);
  const access = { projectId: null, readers: [peer.identityId] };
  const savedSkill = await fixture.catalog.create(fixture.identity, {
    requestKey: "falsify-skill",
    content: { ...skill(), access },
  });
  const builderPersona = await fixture.catalog.create(fixture.identity, {
    requestKey: "builder-persona",
    content: {
      kind: "persona",
      title: "Builder persona",
      objective: "Build checked changes.",
      access,
      skills: [{ id: savedSkill.id, revision: 1 }],
    },
  });
  const challengerPersona = await fixture.catalog.create(fixture.identity, {
    requestKey: "challenger-persona",
    content: {
      kind: "persona",
      title: "Independent challenger",
      objective: "Try to falsify every submitted candidate.",
      access,
      skills: [{ id: savedSkill.id, revision: 1 }],
    },
  });
  const workflow = await fixture.catalog.create(fixture.identity, {
    requestKey: "falsified-workflow",
    content: {
      kind: "workflow",
      title: "Build, falsify, and verify",
      access,
      steps: [
        {
          key: "build",
          skill: { id: savedSkill.id, revision: 1 },
          persona: { id: builderPersona.id, revision: 1 },
          after: [],
          challengers: [{ id: challengerPersona.id, revision: 1 }],
        },
        {
          key: "ship",
          skill: { id: savedSkill.id, revision: 1 },
          persona: { id: builderPersona.id, revision: 1 },
          after: ["build"],
          requireChallenge: true,
        },
      ],
    },
  });
  const client = await mcpClient(fixture.server.url);
  const sdk = new TitanClient({ origin: fixture.server.url.origin });
  const peerServer = serveLocal(fixture.catalog, peer, fixture.telemetry);
  const peerClient = await mcpClient(peerServer.url);
  const peerSdk = new TitanClient({ origin: peerServer.url.origin });
  return {
    ...fixture,
    peer,
    access,
    savedSkill,
    builderPersona,
    challengerPersona,
    workflow,
    client,
    sdk,
    peerServer,
    peerClient,
    peerSdk,
  };
}

async function usingChallenged<T>(
  work: (fixture: Awaited<ReturnType<typeof challengedFixture>>) => Promise<T>,
): Promise<T> {
  const fixture = await challengedFixture();
  try {
    return await work(fixture);
  } finally {
    await closeFixtureResources([
      () => fixture.peerClient.close(),
      () => fixture.peerServer.stop(true),
      () => fixture.client.close(),
      () => fixture.close(),
    ]);
  }
}

async function startChallengedRun(
  fixture: Awaited<ReturnType<typeof challengedFixture>>,
  requireChallenge = false,
): Promise<RunRecord> {
  const reply = await fixture.client.callTool({
    name: "runs_start",
    arguments: {
      requestKey: crypto.randomUUID(),
      workflow: { id: fixture.workflow.id, revision: 1 },
      participants: [fixture.peer.identityId],
      brief: "Deliver with independent falsification.",
      ...(requireChallenge ? { requireChallenge: true } : {}),
    },
  });
  return RunResultSchema.parse(reply.structuredContent).result;
}

async function submitBuild(
  sdk: TitanClient,
  record: RunRecord,
  step: string,
  output: string,
): Promise<RunRecord> {
  const sessionId = crypto.randomUUID();
  const claimed = (
    await sdk.call(RunOperations.claim, {
      id: record.id,
      step,
      expectedRevision: record.revision,
      requestKey: crypto.randomUUID(),
      sessionId,
      harness: "Codex",
      leaseSeconds: 60,
    })
  ).result;
  const active = claimed.steps.find((entry) => entry.key === step);
  return (
    await sdk.call(RunOperations.finish, {
      id: claimed.id,
      step,
      expectedRevision: claimed.revision,
      requestKey: crypto.randomUUID(),
      sessionId,
      token: active?.token ?? crypto.randomUUID(),
      success: true,
      output,
    })
  ).result;
}

async function errorCode(action: Promise<unknown>): Promise<string | null> {
  return action.then(
    () => null,
    (error: unknown) => {
      if (error instanceof CatalogError) return error.code;
      if (error instanceof Error && "code" in error) return String(error.code);
      return "UNKNOWN";
    },
  );
}

export async function falsificationLifecycleJourney(transport: string) {
  return usingChallenged(async (fixture) => {
    let record = await startChallengedRun(fixture, transport === "flag");
    record = await submitBuild(fixture.sdk, record, "build", "Candidate v1 with missing check");
    const firstDigest = record.steps[0]?.candidateDigest ?? "";
    const downstreamBlocked = await errorCode(
      fixture.sdk.call(RunOperations.claim, {
        id: record.id,
        step: "ship",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        sessionId: crypto.randomUUID(),
        harness: "Codex",
      }),
    );
    const selfBypass = await errorCode(
      fixture.sdk.call(RunOperations.challenge, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: firstDigest,
        verdict: "passed",
        persona: { id: fixture.challengerPersona.id, revision: 1 },
        command: "bun test",
        evidence: "Self review attempt under challenger persona",
      }),
    );
    const missingCounterexample = await errorCode(
      fixture.peerSdk.call(RunOperations.challenge, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: firstDigest,
        verdict: "refuted",
        persona: { id: fixture.challengerPersona.id, revision: 1 },
        command: "bun test",
        evidence: "Failed check",
      }),
    );
    record = (
      await fixture.peerSdk.call(RunOperations.challenge, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: firstDigest,
        verdict: "refuted",
        persona: { id: fixture.challengerPersona.id, revision: 1 },
        command: "bun test testing/unit/catalog/arbitration.test.ts",
        evidence: "Assertion failed on missing guard.",
        counterexample: "Input X returned 200 instead of 403.",
      })
    ).result;
    const stateAfterRefute = record.steps[0]?.state ?? "";
    const bypassRefuted = await errorCode(
      fixture.sdk.call(RunOperations.arbitrate, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        decision: "accept",
        reason: "Try to bypass refutation",
      }),
    );
    record = await submitBuild(fixture.sdk, record, "build", "Corrected candidate v2");
    const secondDigest = record.steps[0]?.candidateDigest ?? "";
    const staleDigestRejected = await errorCode(
      fixture.peerSdk.call(RunOperations.challenge, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: firstDigest,
        verdict: "passed",
        persona: { id: fixture.challengerPersona.id, revision: 1 },
        command: "bun test",
        evidence: "Stale hash attempt",
      }),
    );
    const mcpPass = await fixture.peerClient.callTool({
      name: "runs_challenge",
      arguments: {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: secondDigest,
        verdict: "passed",
        persona: { id: fixture.challengerPersona.id, revision: 1 },
        command: "bun test",
        evidence: "Reproduced check against candidate v2.",
      },
    });
    record = RunResultSchema.parse(mcpPass.structuredContent).result;
    const peerArbitrateDenied = await errorCode(
      fixture.peerSdk.call(RunOperations.arbitrate, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        decision: "accept",
        reason: "Non-owner accept attempt",
      }),
    );
    const mcpAccept = await fixture.client.callTool({
      name: "runs_arbitrate",
      arguments: {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        decision: "accept",
        reason: "Independent challenge passed on candidate v2.",
      },
    });
    record = RunResultSchema.parse(mcpAccept.structuredContent).result;
    const runAcceptTooEarly = await errorCode(
      fixture.sdk.call(RunOperations.arbitrate, {
        id: record.id,
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        decision: "accept",
        reason: "Try accepting run before second step",
      }),
    );
    record = await submitBuild(fixture.sdk, record, "ship", "Ship candidate v1");
    record = (
      await fixture.peerSdk.call(RunOperations.challenge, {
        id: record.id,
        step: "ship",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: record.steps[1]?.candidateDigest ?? "",
        verdict: "passed",
        command: "bun test",
        evidence: "Verified ship candidate.",
      })
    ).result;
    record = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        id: record.id,
        step: "ship",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        decision: "accept",
        reason: "Second step verified.",
      })
    ).result;
    record = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        id: record.id,
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        decision: "accept",
        reason: "All steps passed independent challenge.",
      })
    ).result;
    return {
      downstreamBlocked,
      selfBypass,
      missingCounterexample,
      stateAfterRefute,
      bypassRefuted,
      digestChanged: firstDigest !== secondDigest,
      staleDigestRejected,
      peerArbitrateDenied,
      runAcceptTooEarly,
      finalState: record.state,
      publicationState: record.deliveryPacket?.publicationState ?? null,
      challengeCount: record.deliveryPacket?.challengeCount ?? 0,
    };
  });
}

export async function roundBudgetExhaustion(mode: string) {
  return usingChallenged(async (fixture) => {
    let record = await startChallengedRun(fixture);
    for (let attempt = 1; attempt <= RunLimits.attempts; attempt += 1) {
      record = await submitBuild(fixture.sdk, record, "build", `Attempt ${attempt} ${mode}`);
      record = (
        await fixture.peerSdk.call(RunOperations.challenge, {
          id: record.id,
          step: "build",
          expectedRevision: record.revision,
          requestKey: crypto.randomUUID(),
          candidateDigest: record.steps[0]?.candidateDigest ?? "",
          verdict: "refuted",
          persona: { id: fixture.challengerPersona.id, revision: 1 },
          command: "bun test",
          evidence: `Refutation ${attempt}`,
          counterexample: `Counterexample ${attempt}`,
        })
      ).result;
    }
    const acceptBlocked = await errorCode(
      fixture.sdk.call(RunOperations.arbitrate, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        decision: "accept",
        reason: "Cannot accept blocked work",
      }),
    );
    const revised = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        decision: "revise",
        reason: "Recalibrate blocked step",
      })
    ).result;
    const blockedAgain = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        id: revised.id,
        step: mode === "step" ? "build" : null,
        expectedRevision: revised.revision,
        requestKey: crypto.randomUUID(),
        decision: "block",
        reason: "Hold for owner review",
      })
    ).result;
    return {
      exhaustedRunState: record.state,
      exhaustedStepState: record.steps[0]?.state ?? "",
      acceptBlocked,
      revisedRunState: revised.state,
      revisedStepState: revised.steps[0]?.state ?? "",
      blockedState: blockedAgain.state,
    };
  });
}

export async function helperRequestRecovery(mode: string) {
  return usingChallenged(async (fixture) => {
    let record = await startChallengedRun(fixture);
    const sessionId = crypto.randomUUID();
    record = (
      await fixture.sdk.call(RunOperations.claim, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        sessionId,
        harness: "Codex",
      })
    ).result;
    const token = record.steps[0]?.token ?? crypto.randomUUID();
    const askReply = await fixture.client.callTool({
      name: "runs_request",
      arguments: {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        sessionId,
        token,
        responderId: mode === "default-owner" ? null : fixture.peer.identityId,
        question: "Should timeout remain 60 seconds?",
        deadlineSeconds: 60,
      },
    });
    record = RunResultSchema.parse(askReply.structuredContent).result;
    const requestId = record.steps[0]?.requests?.[0]?.id ?? crypto.randomUUID();
    const wrongResponder = await errorCode(
      (mode === "default-owner" ? fixture.peerSdk : fixture.sdk).call(RunOperations.answer, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        requestId,
        answer: "Unauthorized reply",
      }),
    );
    const restarted = new Catalog(fixture.database);
    const responder = mode === "default-owner" ? fixture.identity : fixture.peer;
    const answerKey = crypto.randomUUID();
    const answered = await restarted.runs.answer(responder, {
      id: record.id,
      step: "build",
      expectedRevision: record.revision,
      requestKey: answerKey,
      requestId,
      answer: "Keep 60 seconds.",
    });
    const replayed = await restarted.runs.answer(responder, {
      id: record.id,
      step: "build",
      expectedRevision: record.revision,
      requestKey: answerKey,
      requestId,
      answer: "Keep 60 seconds.",
    });
    return {
      waitingState: record.steps[0]?.state ?? "",
      wrongResponder,
      resumedState: answered.steps[0]?.state ?? "",
      replayedRevision: replayed.revision === answered.revision,
      answerSaved: answered.steps[0]?.requests?.[0]?.answer ?? "",
    };
  });
}

export async function helperRequestExpiredAndEdges(mode: string) {
  return usingChallenged(async (fixture) => {
    let record = await startChallengedRun(fixture);
    const sessionId = crypto.randomUUID();
    record = (
      await fixture.sdk.call(RunOperations.claim, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        sessionId,
        harness: "Codex",
      })
    ).result;
    const token = record.steps[0]?.token ?? crypto.randomUUID();
    if (mode === "not-waiting") {
      return errorCode(
        fixture.sdk.call(RunOperations.answer, {
          id: record.id,
          step: "build",
          expectedRevision: record.revision,
          requestKey: crypto.randomUUID(),
          requestId: crypto.randomUUID(),
          answer: "Too early",
        }),
      );
    }
    record = (
      await fixture.sdk.call(RunOperations.request, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        sessionId,
        token,
        responderId: fixture.peer.identityId,
        question: "Confirm deadline check",
        deadlineSeconds: 60,
      })
    ).result;
    const requestId = record.steps[0]?.requests?.[0]?.id ?? crypto.randomUUID();
    if (mode === "unknown-request") {
      return errorCode(
        fixture.peerSdk.call(RunOperations.answer, {
          id: record.id,
          step: "build",
          expectedRevision: record.revision,
          requestKey: crypto.randomUUID(),
          requestId: crypto.randomUUID(),
          answer: "Wrong ID",
        }),
      );
    }
    const expired = structuredClone(record);
    const first = expired.steps[0]?.requests?.[0];
    if (first) first.deadline = Date.now() - 1000;
    await fixture.database.unsafe(RunSql.update, [
      fixture.identity.workspaceId,
      record.id,
      record.revision,
      expired,
    ]);
    return errorCode(
      fixture.peerSdk.call(RunOperations.answer, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        requestId,
        answer: "Late reply",
      }),
    );
  });
}

export async function arbitrationEdgeRefusals(mode: string) {
  return usingChallenged(async (fixture) => {
    let record = await startChallengedRun(fixture);
    if (mode === "missing-step-challenge") {
      return errorCode(
        fixture.peerSdk.call(RunOperations.challenge, {
          id: record.id,
          step: "unknown",
          expectedRevision: record.revision,
          requestKey: crypto.randomUUID(),
          candidateDigest: "a".repeat(64),
          verdict: "passed",
          command: "bun test",
          evidence: "Missing step",
        }),
      );
    }
    if (mode === "revise-without-step") {
      return errorCode(
        fixture.sdk.call(RunOperations.arbitrate, {
          id: record.id,
          expectedRevision: record.revision,
          requestKey: crypto.randomUUID(),
          decision: "revise",
          reason: "Missing step key",
        }),
      );
    }
    if (mode === "revise-queued-step") {
      return errorCode(
        fixture.sdk.call(RunOperations.arbitrate, {
          id: record.id,
          step: "build",
          expectedRevision: record.revision,
          requestKey: crypto.randomUUID(),
          decision: "revise",
          reason: "Not yet submitted",
        }),
      );
    }
    record = await submitBuild(fixture.sdk, record, "build", "Candidate");
    const digest = record.steps[0]?.candidateDigest ?? "";
    const filled = structuredClone(record);
    const step = filled.steps[0];
    if (step && mode === "challenge-limit") {
      step.challenges = Array.from({ length: RunLimits.challenges }, (_, index) => ({
        id: crypto.randomUUID(),
        candidateDigest: digest,
        verdict: "passed" as const,
        actorId: fixture.peer.identityId,
        persona: { id: fixture.challengerPersona.id, revision: 1 },
        command: "bun test",
        evidence: "Filled",
        counterexample: null,
        time: 1000,
        round: index + 1,
      }));
    }
    if (mode === "arbitration-limit") {
      filled.arbitrations = Array.from({ length: RunLimits.arbitrations }, () => ({
        id: crypto.randomUUID(),
        step: "build",
        candidateDigest: digest,
        decision: "block" as const,
        actorId: fixture.identity.identityId,
        reason: "Filled",
        time: 1000,
      }));
    }
    if (step && mode === "request-limit") {
      step.state = "running";
      step.token = crypto.randomUUID();
      step.expiresAt = Date.now() + 60000;
      step.sessionId = crypto.randomUUID();
      step.requests = Array.from({ length: RunLimits.requests }, () => ({
        id: crypto.randomUUID(),
        originActorId: fixture.identity.identityId,
        responderId: fixture.peer.identityId,
        question: "Filled",
        deadline: Date.now() + 60000,
        status: "answered" as const,
        answer: "Done",
        answeredBy: fixture.peer.identityId,
        answeredAt: 1000,
      }));
    }
    await fixture.database.unsafe(RunSql.update, [
      fixture.identity.workspaceId,
      record.id,
      record.revision,
      filled,
    ]);
    if (mode === "challenge-limit") {
      return errorCode(
        fixture.peerSdk.call(RunOperations.challenge, {
          id: record.id,
          step: "build",
          expectedRevision: record.revision,
          requestKey: crypto.randomUUID(),
          candidateDigest: digest,
          verdict: "passed",
          persona: { id: fixture.challengerPersona.id, revision: 1 },
          command: "bun test",
          evidence: "Over limit",
        }),
      );
    }
    if (mode === "request-limit") {
      return errorCode(
        fixture.sdk.call(RunOperations.request, {
          id: record.id,
          step: "build",
          expectedRevision: record.revision,
          requestKey: crypto.randomUUID(),
          sessionId: step?.sessionId ?? crypto.randomUUID(),
          token: step?.token ?? crypto.randomUUID(),
          question: "Over limit",
          deadlineSeconds: 60,
        }),
      );
    }
    return errorCode(
      fixture.sdk.call(RunOperations.arbitrate, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        decision: "block",
        reason: "Over limit",
      }),
    );
  });
}

async function submitDashboardForm(base: URL, operation: string, fields: Record<string, string>) {
  const body = new URLSearchParams(fields);
  return fetch(new URL(`/dashboard/${operation}`, base), {
    method: "POST",
    redirect: "manual",
    headers: {
      origin: base.origin,
      "content-type": "application/x-www-form-urlencoded",
    },
    body,
  });
}

export async function falsificationDashboardJourney(mode: string) {
  return usingChallenged(async (fixture) => {
    const simpleWorkflow = await fixture.catalog.create(fixture.identity, {
      requestKey: `dash-workflow-${mode}`,
      content: {
        kind: "workflow",
        title: "Single challenged step",
        access: fixture.access,
        steps: [
          {
            key: "build",
            skill: { id: fixture.savedSkill.id, revision: 1 },
            persona: { id: fixture.builderPersona.id, revision: 1 },
            after: [],
            requireChallenge: true,
          },
        ],
      },
    });
    let record = (
      await fixture.sdk.call(RunOperations.start, {
        requestKey: crypto.randomUUID(),
        workflow: { id: simpleWorkflow.id, revision: 1 },
        participants: [fixture.peer.identityId],
        brief: "Dashboard falsification journey.",
      })
    ).result;
    const sessionId = crypto.randomUUID();
    record = (
      await fixture.sdk.call(RunOperations.claim, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        sessionId,
        harness: "Dashboard",
      })
    ).result;
    const askStatus = (
      await submitDashboardForm(fixture.server.url, RunOperations.request, {
        id: record.id,
        step: "build",
        expectedRevision: String(record.revision),
        requestKey: crypto.randomUUID(),
        sessionId,
        token: record.steps[0]?.token ?? "",
        responderId: fixture.peer.identityId,
        question: "Confirm dashboard helper flow?",
        deadlineSeconds: "60",
      })
    ).status;
    record = (await fixture.sdk.call(RunOperations.read, { id: record.id })).result;
    const peerWaitingHtml = await (
      await fetch(new URL(`/dashboard?view=runs&id=${record.id}`, fixture.peerServer.url))
    ).text();
    const answerStatus = (
      await submitDashboardForm(fixture.peerServer.url, RunOperations.answer, {
        id: record.id,
        step: "build",
        expectedRevision: String(record.revision),
        requestKey: crypto.randomUUID(),
        requestId: record.steps[0]?.requests?.[0]?.id ?? "",
        answer: "Confirmed.",
      })
    ).status;
    record = (await fixture.sdk.call(RunOperations.read, { id: record.id })).result;
    record = await submitBuild(fixture.sdk, record, "build", "Dashboard candidate");
    const peerSubmittedHtml = await (
      await fetch(new URL(`/dashboard?view=runs&id=${record.id}`, fixture.peerServer.url))
    ).text();
    const challengeStatus = (
      await submitDashboardForm(fixture.peerServer.url, RunOperations.challenge, {
        id: record.id,
        step: "build",
        expectedRevision: String(record.revision),
        requestKey: crypto.randomUUID(),
        candidateDigest: record.steps[0]?.candidateDigest ?? "",
        verdict: "passed",
        command: "bun test",
        evidence: "Verified from dashboard.",
        counterexample: "",
      })
    ).status;
    record = (await fixture.sdk.call(RunOperations.read, { id: record.id })).result;
    const stepAcceptStatus = (
      await submitDashboardForm(fixture.server.url, RunOperations.arbitrate, {
        id: record.id,
        step: "build",
        expectedRevision: String(record.revision),
        requestKey: crypto.randomUUID(),
        decision: "accept",
        reason: "Accepted via dashboard.",
      })
    ).status;
    record = (await fixture.sdk.call(RunOperations.read, { id: record.id })).result;
    const ownerReadyHtml = await (
      await fetch(new URL(`/dashboard?view=runs&id=${record.id}`, fixture.server.url))
    ).text();
    const runAcceptStatus = (
      await submitDashboardForm(fixture.server.url, RunOperations.arbitrate, {
        id: record.id,
        expectedRevision: String(record.revision),
        requestKey: crypto.randomUUID(),
        decision: "accept",
        reason: "Delivery accepted.",
      })
    ).status;
    const finalHtml = await (
      await fetch(new URL(`/dashboard?view=runs&id=${record.id}`, fixture.server.url))
    ).text();
    return {
      askStatus,
      hasAnswerForm: peerWaitingHtml.includes("Answer request"),
      answerStatus,
      hasChallengeForm: peerSubmittedHtml.includes("Submit challenge"),
      challengeStatus,
      stepAcceptStatus,
      hasAcceptRunForm: ownerReadyHtml.includes("Accept delivery"),
      runAcceptStatus,
      hasDeliveryPacket: finalHtml.includes("pending_authority"),
      hasAudit: finalHtml.includes("Challenge recorded") && finalHtml.includes("Decision recorded"),
    };
  });
}

export async function workflowSelfFalsificationRefusal(mode: string) {
  return usingChallenged(async (fixture) => {
    const challengers =
      mode === "self"
        ? [{ id: fixture.builderPersona.id, revision: 1 }]
        : [
            { id: fixture.challengerPersona.id, revision: 1 },
            { id: fixture.challengerPersona.id, revision: 1 },
          ];
    return errorCode(
      fixture.sdk.call("catalog.create", {
        requestKey: crypto.randomUUID(),
        content: {
          kind: "workflow",
          title: "Invalid self-checked workflow",
          access: fixture.access,
          steps: [
            {
              key: "build",
              skill: { id: fixture.savedSkill.id, revision: 1 },
              persona: { id: fixture.builderPersona.id, revision: 1 },
              after: [],
              challengers,
            },
          ],
        },
      }),
    );
  });
}

export async function cancelAcceptedStepRun(mode: string) {
  return usingChallenged(async (fixture) => {
    let record = await startChallengedRun(fixture, mode === "flag");
    record = await submitBuild(fixture.sdk, record, "build", "Accepted candidate");
    record = (
      await fixture.peerSdk.call(RunOperations.challenge, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: record.steps[0]?.candidateDigest ?? "",
        verdict: "passed",
        persona: { id: fixture.challengerPersona.id, revision: 1 },
        command: "bun test",
        evidence: "Verified build.",
      })
    ).result;
    record = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        decision: "accept",
        reason: "Accept build before cancel.",
      })
    ).result;
    const cancelled = (
      await fixture.sdk.call(RunOperations.cancel, {
        id: record.id,
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
      })
    ).result;
    return {
      runState: cancelled.state,
      firstStepState: cancelled.steps[0]?.state ?? "",
      secondStepState: cancelled.steps[1]?.state ?? "",
      expectedCancelled: RunState.cancelled,
    };
  });
}

export async function competingArbitrationDecisions(mode: string) {
  return usingChallenged(async (fixture) => {
    let record = await startChallengedRun(fixture, mode === "flag");
    record = await submitBuild(fixture.sdk, record, "build", "Concurrent decision candidate");
    record = (
      await fixture.peerSdk.call(RunOperations.challenge, {
        id: record.id,
        step: "build",
        expectedRevision: record.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: record.steps[0]?.candidateDigest ?? "",
        verdict: "passed",
        persona: { id: fixture.challengerPersona.id, revision: 1 },
        command: "bun test",
        evidence: "Verified before competing decisions.",
      })
    ).result;
    const decisions = ["accept", "block"] as const;
    const results = await mapCapped(decisions, 2, async (decision) =>
      errorCode(
        fixture.sdk.call(RunOperations.arbitrate, {
          id: record.id,
          step: "build",
          expectedRevision: record.revision,
          requestKey: crypto.randomUUID(),
          decision,
          reason: `Competing ${decision} request`,
        }),
      ),
    );
    const saved = (await fixture.sdk.call(RunOperations.read, { id: record.id })).result;
    return {
      winners: results.filter((code) => code === null).length,
      conflicts: results.filter((code) => code === "REVISION_CONFLICT").length,
      arbitrations: saved.arbitrations?.length ?? 0,
    };
  });
}
