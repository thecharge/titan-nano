import { isDeepStrictEqual } from "node:util";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { TitanClient } from "@titan/sdk";
import { PersonResultSchema, type RunRecord, RunResultSchema } from "@titan/types";
import { requiredMember, withAccounts } from "./auth.ts";
import { skill } from "./catalog.ts";

async function submitReviewCandidate(
  coordinator: TitanClient,
  workflowId: string,
  reviewerId: string,
) {
  const { result: run } = await coordinator.call("runs.start", {
    requestKey: "start-review",
    workflow: { id: workflowId, revision: 1 },
    participants: [reviewerId],
    brief: "Submit a candidate for independent review.",
    requireChallenge: true,
  });
  const sessionId = crypto.randomUUID();
  const { result: claim } = await coordinator.call("runs.claim", {
    id: run.id,
    requestKey: "claim-build",
    expectedRevision: run.revision,
    step: "build",
    sessionId,
    harness: "codex",
  });
  const token = claim.steps[0]?.token;
  if (!token) throw new Error("Missing claim token");
  return (
    await coordinator.call("runs.finish", {
      id: run.id,
      requestKey: "submit-candidate",
      expectedRevision: claim.revision,
      step: "build",
      sessionId,
      token,
      success: true,
      output: "A candidate with recorded checks.",
    })
  ).result;
}

export async function authenticatedReview(mode: string, algorithm: string) {
  return withAccounts(async (catalog, owner, base, issuer, members) => {
    const member = requiredMember(members, "editor");
    const access = { projectId: null, readers: [member.identityId] };
    const { id: skillId } = await catalog.create(owner, {
      requestKey: "create-builder-skill",
      content: { ...skill(), access },
    });
    const workflow = await catalog.create(owner, {
      requestKey: "create-review-workflow",
      content: {
        kind: "workflow",
        title: "Authenticated review",
        access,
        steps: [{ key: "build", skill: { id: skillId, revision: 1 }, persona: null, after: [] }],
      },
    });
    const token = await issuer.sign();
    const coordinator = new TitanClient({ origin: base.origin, token });
    const run = await submitReviewCandidate(coordinator, workflow.id, member.identityId);
    const digest = run.steps[0]?.candidateDigest;
    if (!digest) throw new Error("Missing candidate digest");
    const reviewer = new Client({ name: "independent-reviewer", version: "1" });
    const reviewerToken = mode === "same-account" ? token : await issuer.sign("editor-account");
    try {
      await reviewer.connect(
        new StreamableHTTPClientTransport(new URL("/mcp", base), {
          requestInit: { headers: { authorization: `Bearer ${reviewerToken}` } },
        }),
      );
      const person = PersonResultSchema.parse(
        (await reviewer.callTool({ name: "people_me", arguments: {} })).structuredContent,
      ).result;
      const visible = RunResultSchema.parse(
        (await reviewer.callTool({ name: "runs_read", arguments: { id: run.id } }))
          .structuredContent,
      ).result;
      const outcome = await reviewWithEvents(coordinator, reviewer, visible, digest, mode);
      return { independent: person.identityId === member.identityId, ...outcome };
    } finally {
      await reviewer.close();
    }
  }, algorithm);
}

async function reviewWithEvents(
  coordinator: TitanClient,
  reviewer: Client,
  run: RunRecord,
  digest: string,
  mode: string,
) {
  const cursor = { id: run.id, after: String(run.revision - 1) };
  const stream = coordinator.events(cursor, AbortSignal.timeout(6000));
  try {
    const submitted = (await stream.next()).value;
    if (submitted?.action !== "runs.finish" || submitted.revision !== run.revision)
      throw new Error("Missing candidate submission event");
    const reply = CallToolResultSchema.parse(
      await reviewer.callTool({
        name: "runs_challenge",
        arguments: {
          id: run.id,
          requestKey: "record-review",
          expectedRevision: run.revision,
          step: "build",
          candidateDigest: mode === "wrong-digest" ? "0".repeat(64) : digest,
          verdict: "passed",
          persona: null,
          command: "bun test",
          evidence: "The candidate passed its checked case.",
        },
      }),
    );
    if (reply.isError) {
      const saved = await coordinator.call("runs.events", {
        id: run.id,
        after: String(run.revision),
      });
      return { error: JSON.stringify(reply.content), events: saved.result.events.length };
    }
    const live = (await stream.next()).value;
    await stream.return();
    const resumed = coordinator.events(
      { id: run.id, after: submitted.sequence },
      AbortSignal.timeout(6000),
    );
    try {
      const replay = (await resumed.next()).value;
      const saved = RunResultSchema.parse(reply.structuredContent).result;
      return {
        action: live?.action,
        eventMatches:
          live?.entryId === saved.id &&
          live.revision === saved.revision &&
          live.sequence === String(saved.revision),
        replayMatches: live !== undefined && isDeepStrictEqual(replay, live),
        digestMatches: saved.steps[0]?.challenges?.[0]?.candidateDigest === digest,
        reviewerMatches: saved.steps[0]?.challenges?.[0]?.actorId === live?.authorId,
      };
    } finally {
      await resumed.return();
    }
  } finally {
    await stream.return();
  }
}
