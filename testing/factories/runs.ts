import { Catalog, CatalogError } from "@titan/catalog";
import {
  CatalogSql,
  ErrorCode,
  RunLimits,
  RunOperations,
  RunSql,
  RunState,
} from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { serveLocal } from "@titan/server";
import { type RunRecord, RunRecordSchema, RunResultSchema, type Transaction } from "@titan/types";
import { workflowRunBrowser } from "./browser-process.ts";
import { FixtureDatabase, skill } from "./catalog.ts";
import { closeFixtureResources } from "./fixture-cleanup.ts";
import { api, mcpClient, serverFixture } from "./server.ts";

async function runFixture() {
  const fixture = await serverFixture();
  const peer = { ...fixture.identity, identityId: crypto.randomUUID() };
  await fixture.database.unsafe(FixtureDatabase.membership, [
    peer.workspaceId,
    peer.identityId,
    "editor",
  ]);
  const access = { projectId: null, readers: [peer.identityId] };
  const savedSkill = await fixture.catalog.create(fixture.identity, {
    requestKey: "skill",
    content: { ...skill(), access },
  });
  const persona = await fixture.catalog.create(fixture.identity, {
    requestKey: "persona",
    content: {
      kind: "persona",
      title: "Runtime builder",
      objective: "Report work and its checks.",
      access,
      skills: [{ id: savedSkill.id, revision: 1 }],
    },
  });
  const workflow = await fixture.catalog.create(fixture.identity, {
    requestKey: "workflow",
    content: {
      kind: "workflow",
      title: "Build and check",
      access,
      steps: [
        {
          key: "build",
          skill: { id: savedSkill.id, revision: 1 },
          persona: { id: persona.id, revision: 1 },
          after: [],
        },
        {
          key: "check",
          skill: { id: savedSkill.id, revision: 1 },
          persona: null,
          after: ["build"],
        },
      ],
    },
  });
  const client = await mcpClient(fixture.server.url);
  const sdk = new TitanClient({ origin: fixture.server.url.origin });
  const start = {
    requestKey: "start",
    workflow: { id: workflow.id, revision: 1 },
    participants: [peer.identityId],
    brief: "Build the change, then run its checks.",
  };
  const record = RunResultSchema.parse(
    (await client.callTool({ name: "runs_start", arguments: start })).structuredContent,
  ).result;
  return {
    ...fixture,
    peer,
    savedSkill,
    workflow,
    client,
    sdk,
    start,
    record,
    sessionId: crypto.randomUUID(),
  };
}
async function usingRun<T>(
  work: (fixture: Awaited<ReturnType<typeof runFixture>>) => Promise<T>,
): Promise<T> {
  const fixture = await runFixture();
  try {
    return await work(fixture);
  } finally {
    await closeFixtureResources([() => fixture.client.close(), () => fixture.close()]);
  }
}

export async function refusedRunCancellation(contextual: boolean) {
  return usingRun(async (fixture) => {
    const peer = contextual ? { ...fixture.peer, contextId: crypto.randomUUID() } : fixture.peer;
    const error = await fixture.catalog.runs
      .cancel(peer, {
        id: fixture.record.id,
        requestKey: "peer-cancel",
        expectedRevision: fixture.record.revision,
      })
      .then(
        () => null,
        (error: unknown) => {
          if (!(error instanceof CatalogError)) throw error;
          return error.code;
        },
      );
    const retained = await fixture.catalog.runs.read(fixture.identity, { id: fixture.record.id });
    return { error, state: retained.state, revision: retained.revision };
  });
}

export async function expiredQueuedRun(offset: number) {
  return usingRun(async (fixture) => {
    const aged = RunRecordSchema.parse({
      ...fixture.record,
      history: fixture.record.history.map((event) => ({
        ...event,
        time: Date.now() - RunLimits.maximumRuntimeMs - offset,
      })),
    });
    await fixture.database.unsafe(RunSql.update, [aged.workspaceId, aged.id, aged.revision, aged]);
    const error = await fixture.catalog.runs
      .claim(fixture.identity, claim(aged, fixture.sessionId))
      .then(
        () => null,
        (error: unknown) => {
          if (!(error instanceof CatalogError)) throw error;
          return error.code;
        },
      );
    const retained = await fixture.catalog.runs.read(fixture.identity, { id: aged.id });
    return {
      error,
      state: retained.state,
      revision: retained.revision,
      attempts: retained.steps[0]?.attempts,
    };
  });
}
export async function stepClaimGuard(mode: string) {
  return usingRun(async (fixture) => {
    let record = fixture.record;
    if (mode !== "queued" && mode !== "missing")
      record = await fixture.catalog.runs.claim(fixture.identity, claim(record, fixture.sessionId));
    if (mode === "reported")
      record = await fixture.catalog.runs.finish(
        fixture.identity,
        finish(record, fixture.sessionId),
      );
    if (mode === "expired") {
      record = RunRecordSchema.parse({
        ...record,
        steps: record.steps.map((step) =>
          step.key === "build" ? { ...step, expiresAt: 0 } : step,
        ),
      });
      await fixture.database.unsafe(RunSql.update, [
        record.workspaceId,
        record.id,
        record.revision,
        record,
      ]);
    }
    const before = JSON.stringify(record);
    const response = await api(
      fixture.server.url,
      RunOperations.claim,
      claim(record, crypto.randomUUID(), mode === "missing" ? "missing" : "build"),
    );
    const status = response.status;
    await response.body?.cancel();
    const saved = await fixture.catalog.runs.read(fixture.identity, { id: record.id });
    return {
      status,
      unchanged: before === JSON.stringify(saved),
      state: saved.steps[0]?.state,
      attempts: saved.steps[0]?.attempts,
      revision: saved.revision,
    };
  });
}
function claim(record: RunRecord, sessionId: string, step = "build") {
  return {
    id: record.id,
    expectedRevision: record.revision,
    requestKey: crypto.randomUUID(),
    step,
    sessionId,
    harness: "Scripted coding harness",
  };
}
function ownedClaim(record: RunRecord, sessionId: string, step = "build") {
  const current = record.steps.find((entry) => entry.key === step);
  return {
    id: record.id,
    expectedRevision: record.revision,
    requestKey: crypto.randomUUID(),
    step,
    sessionId,
    token: current?.token ?? crypto.randomUUID(),
  };
}
function finish(record: RunRecord, sessionId: string, success = true, step = "build") {
  return {
    ...ownedClaim(record, sessionId, step),
    success,
    output: success
      ? "Command checks passed for the recorded change."
      : "The command failed. No external effect was requested.",
  };
}
export async function runJourney(mode: string) {
  return usingRun(async (fixture) => {
    const claimed = (
      await fixture.sdk.call(RunOperations.claim, claim(fixture.record, fixture.sessionId))
    ).result;
    const sent = finish(claimed, fixture.sessionId);
    const reported = (await fixture.sdk.call(RunOperations.finish, sent)).result;
    const retry = (await fixture.sdk.call(RunOperations.finish, sent)).result;
    await fixture.server.stop(true);
    const replacement = serveLocal(fixture.catalog, fixture.identity, fixture.telemetry);
    try {
      const read = RunResultSchema.parse(
        await (await api(replacement.url, RunOperations.read, { id: reported.id })).json(),
      ).result;
      const next = await fixture.catalog.runs.claim(
        fixture.identity,
        claim(read, fixture.sessionId, "check"),
      );
      const done = await fixture.catalog.runs.finish(
        fixture.identity,
        finish(next, fixture.sessionId, true, "check"),
      );
      return {
        replay: retry.revision === reported.revision,
        recovered: read.steps[0]?.output === reported.steps[0]?.output,
        state: done.state,
        pinned:
          done.steps[0]?.persona?.id ===
          (mode === "persona"
            ? fixture.record.steps[0]?.persona?.id
            : claimed.steps[0]?.persona?.id),
        attempts: done.steps.map((step) => step.attempts),
      };
    } finally {
      await replacement.stop(true);
    }
  });
}
export async function refusedRun(mode: string) {
  return usingRun(async (fixture) => {
    if (mode === "dependency")
      return (
        await api(
          fixture.server.url,
          RunOperations.claim,
          claim(fixture.record, fixture.sessionId, "check"),
        )
      ).status;
    const claimed = await fixture.catalog.runs.claim(
      fixture.identity,
      claim(fixture.record, fixture.sessionId),
    );
    const input = finish(claimed, fixture.sessionId);
    if (mode === "token") input.token = crypto.randomUUID();
    if (mode === "session") input.sessionId = crypto.randomUUID();
    if (mode === "revision") input.expectedRevision = 1;
    return (await api(fixture.server.url, RunOperations.finish, input)).status;
  });
}
export async function competingClaims(mode: string) {
  return usingRun(async (fixture) => {
    const first = fixture.catalog.runs
      .claim(fixture.identity, claim(fixture.record, fixture.sessionId))
      .then(
        () => true,
        () => false,
      );
    const second = fixture.catalog.runs
      .claim(fixture.identity, claim(fixture.record, crypto.randomUUID()))
      .then(
        () => true,
        () => false,
      );
    const results = [await first, await second];
    const record = await fixture.catalog.runs.read(fixture.identity, { id: fixture.record.id });
    return {
      winners: results.filter(Boolean).length,
      attempts: record.steps[0]?.attempts,
      revision: record.revision,
      mode,
    };
  });
}
export async function exhaustedRun(mode: string) {
  return usingRun(async (fixture) => {
    let record = fixture.record;
    for (let attempt = 0; attempt < 3; attempt++) {
      record = await fixture.catalog.runs.claim(fixture.identity, claim(record, fixture.sessionId));
      record = await fixture.catalog.runs.finish(
        fixture.identity,
        finish(record, fixture.sessionId, false),
      );
    }
    const listed = await fixture.catalog.runs.list(fixture.identity, { state: RunState.failed });
    const refused = await fixture.catalog.runs
      .claim(fixture.identity, claim(record, fixture.sessionId))
      .then(
        () => false,
        () => true,
      );
    const status = (
      await fetch(new URL(`/dashboard?view=runs&id=${record.id}`, fixture.server.url))
    ).status;
    return {
      failed: listed[0]?.id === record.id,
      attempts: record.steps[0]?.attempts,
      refused,
      status,
      mode,
    };
  });
}
export async function revokedRun(mode: string) {
  return usingRun(async (fixture) => {
    const before = await fixture.catalog.runs.read(fixture.peer, { id: fixture.record.id });
    await fixture.catalog.update(fixture.identity, {
      id: fixture.savedSkill.id,
      expectedRevision: 1,
      requestKey: "revoke",
      content: { ...fixture.savedSkill.content, access: { projectId: null, readers: [] } },
    });
    const denied = await fixture.catalog.runs.read(fixture.peer, { id: before.id }).then(
      () => false,
      () => true,
    );
    const listed = await fixture.catalog.runs.list(fixture.peer, {});
    const result = await fixture.catalog.runs
      .claim(fixture.peer, claim(before, fixture.sessionId))
      .then(
        () => false,
        () => true,
      );
    return { denied, list: listed.length, claimDenied: result, mode };
  });
}
export async function expiredClaim(mode: string) {
  return usingRun(async (fixture) => {
    const old = await fixture.catalog.runs.claim(
      fixture.identity,
      claim(fixture.record, fixture.sessionId),
    );
    await fixture.database.unsafe(
      "UPDATE titan_run SET record=jsonb_set(record,'{steps,0,expiresAt}',to_jsonb($3::bigint)) WHERE workspace_id=$1 AND id=$2",
      [fixture.identity.workspaceId, old.id, Date.now() - 1],
    );
    const renewed = await fixture.catalog.runs.claim(
      fixture.identity,
      claim(old, crypto.randomUUID()),
    );
    const stale = finish(old, fixture.sessionId);
    stale.expectedRevision = renewed.revision;
    const rejected = await fixture.catalog.runs.finish(fixture.identity, stale).then(
      () => false,
      () => true,
    );
    return {
      rejected,
      attempts: renewed.steps[0]?.attempts,
      tokenChanged: old.steps[0]?.token !== renewed.steps[0]?.token,
      mode,
    };
  });
}
export async function abandonedRun(mode: string) {
  return usingRun(async (fixture) => {
    const actor = mode === "owner" ? fixture.identity : fixture.peer;
    let record = fixture.record;
    for (let attempt = 0; attempt < 3; attempt++) {
      record = await fixture.catalog.runs.claim(actor, claim(record, crypto.randomUUID()));
      await fixture.database.unsafe(
        "UPDATE titan_run SET record=jsonb_set(record,'{steps,0,expiresAt}',to_jsonb($3::bigint)) WHERE workspace_id=$1 AND id=$2",
        [fixture.identity.workspaceId, record.id, Date.now() - 1],
      );
    }
    const abandoned = await fixture.catalog.runs.claim(actor, claim(record, crypto.randomUUID()));
    const stale = finish(record, record.steps[0]?.sessionId ?? fixture.sessionId);
    stale.expectedRevision = abandoned.revision;
    const refused = await fixture.catalog.runs.finish(actor, stale).then(
      () => false,
      () => true,
    );
    const saved = await fixture.catalog.runs.read(actor, { id: record.id });
    return {
      state: saved.state,
      attempts: saved.steps[0]?.attempts,
      token: saved.steps[0]?.token,
      expiresAt: saved.steps[0]?.expiresAt,
      history: saved.history.length,
      refused,
    };
  });
}
export async function cancelledRun(mode: string) {
  return usingRun(async (fixture) => {
    const input = { id: fixture.record.id, expectedRevision: 1, requestKey: "cancel" };
    const cancelled = RunResultSchema.parse(
      mode === "first"
        ? await (await api(fixture.server.url, RunOperations.cancel, input)).json()
        : (await fixture.client.callTool({ name: "runs_cancel", arguments: input }))
            .structuredContent,
    ).result;
    const refused = await fixture.catalog.runs
      .claim(fixture.identity, claim(cancelled, fixture.sessionId))
      .then(
        () => false,
        () => true,
      );
    return { state: cancelled.state, refused, mode };
  });
}

export async function renewedRun(mode: string) {
  return usingRun(async (fixture) => {
    const claimed = await fixture.sdk.call(RunOperations.claim, {
      ...claim(fixture.record, fixture.sessionId),
      leaseSeconds: 1,
    });
    const step = claimed.result.steps[0];
    const input = {
      id: claimed.result.id,
      expectedRevision: claimed.result.revision,
      requestKey: crypto.randomUUID(),
      step: "build",
      sessionId: fixture.sessionId,
      token: step?.token ?? crypto.randomUUID(),
      leaseSeconds: 300,
    };
    const renewed = RunResultSchema.parse(
      mode === "mcp"
        ? (await fixture.client.callTool({ name: "runs_renew", arguments: input }))
            .structuredContent
        : await (await api(fixture.server.url, RunOperations.renew, input)).json(),
    ).result;
    const replay = (await fixture.sdk.call(RunOperations.renew, input)).result;
    const events = await fixture.sdk.call(RunOperations.events, { id: renewed.id, after: "2" });
    const done = await fixture.sdk.call(RunOperations.finish, finish(renewed, fixture.sessionId));
    return {
      extended: (renewed.steps[0]?.expiresAt ?? 0) > (step?.expiresAt ?? 0),
      token: renewed.steps[0]?.token === step?.token,
      attempts: renewed.steps[0]?.attempts,
      replay: replay.revision === renewed.revision,
      action: events.result.events[0]?.action,
      reported: done.result.steps[0]?.state,
    };
  });
}

export async function refusedRenewal(mode: string) {
  return usingRun(async (fixture) => {
    const claimed = await fixture.catalog.runs.claim(
      fixture.identity,
      claim(fixture.record, fixture.sessionId),
    );
    const input = {
      id: claimed.id,
      expectedRevision: claimed.revision,
      requestKey: crypto.randomUUID(),
      step: "build",
      sessionId: fixture.sessionId,
      token: claimed.steps[0]?.token ?? crypto.randomUUID(),
      leaseSeconds: 300,
    };
    if (mode === "session") input.sessionId = crypto.randomUUID();
    if (mode === "token") input.token = crypto.randomUUID();
    if (mode === "revision") input.expectedRevision = 1;
    if (mode === "missing") input.step = "missing";
    if (mode === "too-long") input.leaseSeconds = 301;
    if (mode === "zero") input.leaseSeconds = 0;
    if (mode === "runtime")
      await fixture.database.unsafe(
        "UPDATE titan_run SET record=jsonb_set(record,'{history,0,time}',to_jsonb($3::bigint)) WHERE workspace_id=$1 AND id=$2",
        [fixture.identity.workspaceId, claimed.id, Date.now() - 3600001],
      );
    if (mode === "expired")
      await fixture.database.unsafe(
        "UPDATE titan_run SET record=jsonb_set(record,'{steps,0,expiresAt}',to_jsonb($3::bigint)) WHERE workspace_id=$1 AND id=$2",
        [fixture.identity.workspaceId, claimed.id, Date.now() - 1],
      );
    return (await api(fixture.server.url, RunOperations.renew, input)).status;
  });
}

export async function lateRunReport(mode: string) {
  return usingRun(async (fixture) => {
    const claimed = await fixture.catalog.runs.claim(
      fixture.identity,
      claim(fixture.record, fixture.sessionId),
    );
    await fixture.database.unsafe(
      "UPDATE titan_run SET record=jsonb_set(record,'{history,0,time}',to_jsonb($3::bigint)) WHERE workspace_id=$1 AND id=$2",
      [fixture.identity.workspaceId, claimed.id, Date.now() - RunLimits.maximumRuntimeMs - 1],
    );
    const input = finish(claimed, fixture.sessionId);
    const refused =
      mode === "mcp"
        ? (await fixture.client.callTool({ name: "runs_finish", arguments: input })).isError ===
          true
        : (await api(fixture.server.url, RunOperations.finish, input)).status === 409;
    const current = await fixture.catalog.runs.read(fixture.identity, { id: claimed.id });
    return { refused, revision: current.revision, step: current.steps[0]?.state };
  });
}

export async function retiredRunInput(kind: string, transport: string) {
  return usingRun(async (fixture) => {
    const target =
      kind === "workflow"
        ? fixture.workflow
        : kind === "persona"
          ? fixture.record.steps[0]?.persona
          : fixture.savedSkill;
    if (!target) throw new Error("Missing pinned test input");
    await fixture.sdk.call("catalog.delete", {
      id: target.id,
      expectedRevision: target.revision,
      requestKey: crypto.randomUUID(),
    });
    const input = { ...fixture.start, requestKey: crypto.randomUUID() };
    const refused =
      transport === "mcp"
        ? (await fixture.client.callTool({ name: "runs_start", arguments: input })).isError === true
        : !(await api(fixture.server.url, RunOperations.start, input)).ok;
    const retained = (await fixture.sdk.call(RunOperations.read, { id: fixture.record.id })).result;
    const listed = (await fixture.sdk.call(RunOperations.list, {})).result;
    const retried = (await fixture.sdk.call(RunOperations.start, fixture.start)).result;
    return {
      refused,
      count: listed.length,
      retained: retained.id === fixture.record.id,
      replay: retried.id === fixture.record.id,
    };
  });
}

async function boundaryRecord(fixture: Awaited<ReturnType<typeof runFixture>>, mode: string) {
  let record = await fixture.catalog.runs.claim(
    fixture.identity,
    claim(fixture.record, fixture.sessionId),
  );
  if (mode === "complete" || mode === "escaped" || mode === "over-complete") {
    record = await fixture.catalog.runs.finish(fixture.identity, finish(record, fixture.sessionId));
    record = await fixture.catalog.runs.claim(
      fixture.identity,
      claim(record, fixture.sessionId, "check"),
    );
  }
  return record;
}

async function boundaryChange(
  fixture: Awaited<ReturnType<typeof runFixture>>,
  record: RunRecord,
  mode: string,
) {
  await fixture.database.unsafe(RunSql.update, [
    fixture.identity.workspaceId,
    record.id,
    record.revision,
    record,
  ]);
  const operation = mode === "renew" ? RunOperations.renew : RunOperations.finish;
  const input =
    mode === "renew"
      ? { ...ownedClaim(record, fixture.sessionId), leaseSeconds: 300 }
      : {
          ...finish(
            record,
            fixture.sessionId,
            true,
            mode === "complete" || mode === "escaped" || mode === "over-complete"
              ? "check"
              : "build",
          ),
          output: mode === "escaped" ? "\u0001".repeat(RunLimits.output) : "Checked result",
        };
  const response =
    mode === "cancel" || mode === "over-cancel"
      ? await api(fixture.server.url, RunOperations.cancel, {
          id: record.id,
          expectedRevision: record.revision,
          requestKey: crypto.randomUUID(),
        })
      : await api(fixture.server.url, operation, input);
  const current = (await fixture.sdk.call(RunOperations.read, { id: record.id })).result;
  return { status: response.status, current };
}

export async function fullRunHistory(mode: string) {
  return usingRun(async (fixture) => {
    const record = await boundaryRecord(fixture, mode);
    const last = record.history.at(-1);
    if (!last) throw new Error("Missing test history");
    record.history = Array.from({ length: RunLimits.events }, (_, index) => ({
      ...last,
      revision: index + 1,
      time: Date.now(),
    }));
    record.revision = RunLimits.events;
    const { status, current } = await boundaryChange(fixture, record, mode);
    return {
      status,
      state: current.state,
      history: current.history.length,
      revision: current.revision,
    };
  });
}

export async function fullRunBytes(mode: string) {
  return usingRun(async (fixture) => {
    const record = await boundaryRecord(fixture, mode);
    const last = record.history.at(-1);
    if (!last) throw new Error("Missing test history");
    record.history = Array.from({ length: RunLimits.events / 2 }, (_, index) => ({
      ...last,
      revision: index + 1,
      output: "",
    }));
    record.revision = record.history.length;
    const target = mode.startsWith("over-")
      ? RunLimits.maximumBytes + RunLimits.finalBytes + 1
      : RunLimits.maximumBytes - 1;
    let remaining = target - Buffer.byteLength(JSON.stringify(record));
    for (const event of record.history) {
      event.output = "r".repeat(Math.min(RunLimits.output, remaining));
      remaining -= event.output.length;
    }
    if (remaining !== 0) throw new Error("Incomplete test padding");
    const history = JSON.stringify(record.history);
    const { status, current } = await boundaryChange(fixture, record, mode);
    return {
      status,
      state: current.state,
      retained: JSON.stringify(current.history.slice(0, record.history.length)) === history,
      unchanged: current.revision === record.revision,
    };
  });
}

export async function invalidRunHistory(state: string) {
  return usingRun(async (fixture) => {
    const first = fixture.record.history[0];
    return RunRecordSchema.safeParse({
      ...fixture.record,
      state,
      history: Array.from({ length: RunLimits.events + RunLimits.finalEvents }, () => first),
    }).success;
  });
}

export async function cappedRunClaim(seconds: number) {
  return usingRun(async (fixture) => {
    const deadline = Date.now() + 5000;
    await fixture.database.unsafe(
      "UPDATE titan_run SET record=jsonb_set(record,'{history,0,time}',to_jsonb($3::bigint)) WHERE workspace_id=$1 AND id=$2",
      [fixture.identity.workspaceId, fixture.record.id, deadline - RunLimits.maximumRuntimeMs],
    );
    const claimed = RunResultSchema.parse(
      (
        await fixture.client.callTool({
          name: "runs_claim",
          arguments: { ...claim(fixture.record, fixture.sessionId), leaseSeconds: seconds },
        })
      ).structuredContent,
    ).result;
    return {
      bounded: (claimed.steps[0]?.expiresAt ?? Number.POSITIVE_INFINITY) <= deadline,
      active: (claimed.steps[0]?.expiresAt ?? 0) > Date.now(),
      attempts: claimed.steps[0]?.attempts,
    };
  });
}

export async function boundedRenewal(mode: string) {
  return usingRun(async (fixture) => {
    const claimed = await fixture.catalog.runs.claim(fixture.identity, {
      ...claim(fixture.record, fixture.sessionId),
      leaseSeconds: 300,
    });
    const deadline = Date.now() + 5000;
    if (mode === "runtime")
      await fixture.database.unsafe(
        "UPDATE titan_run SET record=jsonb_set(record,'{history,0,time}',to_jsonb($3::bigint)) WHERE workspace_id=$1 AND id=$2",
        [fixture.identity.workspaceId, claimed.id, deadline - 3600000],
      );
    const renewed = await fixture.sdk.call(RunOperations.renew, {
      id: claimed.id,
      expectedRevision: claimed.revision,
      requestKey: "bounded-renewal",
      step: "build",
      sessionId: fixture.sessionId,
      token: claimed.steps[0]?.token ?? crypto.randomUUID(),
      leaseSeconds: mode === "runtime" ? 300 : 1,
    });
    return {
      bounded:
        renewed.result.steps[0]?.expiresAt ===
        (mode === "runtime" ? deadline : claimed.steps[0]?.expiresAt),
      attempts: renewed.result.steps[0]?.attempts,
    };
  });
}

export async function runsInBrowser(width: number) {
  return usingRun(async (fixture) => workflowRunBrowser(fixture.server.url, width));
}
export async function runStream(mode: string) {
  return usingRun(async (fixture) => {
    const claimed = await fixture.catalog.runs.claim(
      fixture.identity,
      claim(fixture.record, fixture.sessionId),
    );
    const events = fixture.sdk.events({ id: claimed.id, after: mode === "replay" ? "1" : "0" });
    try {
      const next = await events.next();
      return {
        revision: next.value?.revision,
        entry: next.value?.entryId === claimed.id,
        action: next.value?.action,
      };
    } finally {
      await events.return();
    }
  });
}

export async function privateRun(mode: string) {
  return usingRun(async (fixture) => {
    const outsider = { ...fixture.identity, identityId: crypto.randomUUID() };
    await fixture.database.unsafe(FixtureDatabase.membership, [
      outsider.workspaceId,
      outsider.identityId,
      "editor",
    ]);
    const caller = mode === "outsider" ? outsider : fixture.peer;
    const id = mode === "unknown" ? crypto.randomUUID() : fixture.record.id;
    const refused = await fixture.catalog.runs.read(caller, { id }).then(
      () => false,
      () => true,
    );
    const listed = await fixture.catalog.runs.list(outsider, {});
    return { refused, visible: listed.length };
  });
}
export async function revokedRunStream(mode: string) {
  return usingRun(async (fixture) => {
    const server = serveLocal(fixture.catalog, fixture.peer, fixture.telemetry);
    const sdk = new TitanClient({ origin: server.url.origin });
    const events = sdk.events({ id: fixture.record.id });
    try {
      const first = await events.next();
      await fixture.catalog.update(fixture.identity, {
        id: fixture.savedSkill.id,
        expectedRevision: 1,
        requestKey: "revoke-stream",
        content: { ...fixture.savedSkill.content, access: { projectId: null, readers: [] } },
      });
      await fixture.catalog.runs.claim(fixture.identity, claim(fixture.record, fixture.sessionId));
      const closed = await events.next().then(
        (next) => next.done === true,
        () => true,
      );
      return { first: first.value?.revision, closed, mode };
    } finally {
      await events.return();
      await server.stop(true);
    }
  });
}
export async function runCapacity(mode: string) {
  return usingRun(async (fixture) => {
    await fixture.database.unsafe(
      "WITH ids AS MATERIALIZED (SELECT gen_random_uuid() AS id FROM generate_series(1,127)) INSERT INTO titan_run(workspace_id,id,owner_id,revision,record) SELECT r.workspace_id,ids.id,r.owner_id,r.revision,jsonb_set(r.record,'{id}',to_jsonb(ids.id::text)) FROM titan_run r CROSS JOIN ids WHERE r.workspace_id=$1 AND r.id=$2",
      [fixture.identity.workspaceId, fixture.record.id],
    );
    const result = await api(fixture.server.url, RunOperations.start, {
      ...fixture.start,
      requestKey: "capacity",
    });
    const other = await fixture.catalog.runs.start(fixture.peer, {
      ...fixture.start,
      requestKey: "peer-capacity",
    });
    return { status: result.status, other: other.ownerId === fixture.peer.identityId, mode };
  });
}

export async function visibleRunPage(mode: string) {
  return usingRun(async (fixture) => {
    const access = { projectId: null, readers: [fixture.peer.identityId] };
    const saved = await fixture.catalog.create(fixture.identity, {
      requestKey: "page-skill",
      content: { ...skill(), access },
    });
    const workflow = await fixture.catalog.create(fixture.identity, {
      requestKey: "page-workflow",
      content: {
        kind: "workflow",
        title: "Visible workflow",
        access,
        steps: [{ key: "read", skill: { id: saved.id, revision: 1 }, persona: null, after: [] }],
      },
    });
    const visible = await fixture.catalog.runs.start(fixture.identity, {
      requestKey: "page-run",
      workflow: { id: workflow.id, revision: 1 },
      participants: [fixture.peer.identityId],
      brief: "Keep this run visible.",
    });
    const revoked = mode === "skill" ? fixture.savedSkill : fixture.workflow;
    await fixture.catalog.update(fixture.identity, {
      id: revoked.id,
      expectedRevision: 1,
      requestKey: "page-revoke",
      content: { ...revoked.content, access: { projectId: null, readers: [] } },
    });
    await fixture.database.unsafe(
      "UPDATE titan_run SET id=$3::uuid,record=jsonb_set(record,'{id}',to_jsonb($3::uuid::text)) WHERE workspace_id=$1 AND id=$2",
      [fixture.identity.workspaceId, fixture.record.id, "00000000-0000-4000-8000-000000000001"],
    );
    await fixture.database.unsafe(
      "UPDATE titan_run SET id=$3::uuid,record=jsonb_set(record,'{id}',to_jsonb($3::uuid::text)) WHERE workspace_id=$1 AND id=$2",
      [fixture.identity.workspaceId, visible.id, "ffffffff-ffff-4fff-bfff-ffffffffffff"],
    );
    const page = await fixture.catalog.runs.list(fixture.peer, { limit: 1 });
    return { count: page.length, title: page[0]?.workflow.content.title };
  });
}

export async function changedRunRead(mode: string) {
  return usingRun(async (fixture) => {
    let listed = false;
    const database = new Proxy(fixture.database, {
      get(target, key) {
        if (key === "begin")
          return (work: (transaction: Transaction) => Promise<unknown>) =>
            target.begin(async (transaction) =>
              work(
                new Proxy(transaction, {
                  get(current, field) {
                    if (field === "unsafe")
                      return (query: string, values: unknown[]) => {
                        if (listed && query === CatalogSql.read)
                          throw new CatalogError(
                            mode === "missing" ? ErrorCode.missing : ErrorCode.internal,
                            "Read changed after listing",
                          );
                        if (query === RunSql.list) listed = true;
                        return current.unsafe(query, values);
                      };
                    const value = Reflect.get(current, field);
                    return typeof value === "function" ? value.bind(current) : value;
                  },
                }),
              ),
            );
        const value = Reflect.get(target, key);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    return await new Catalog(database).runs.list(fixture.identity, {}).then(
      (records) => ({ count: records.length, error: null }),
      (error: unknown) => ({
        count: null,
        error: error instanceof CatalogError ? error.code : "unknown",
      }),
    );
  });
}

export async function stoppedRunForm(mode: string) {
  return usingRun(async (fixture) => {
    const response = await fetch(new URL("/dashboard/runs.stop", fixture.server.url), {
      method: "POST",
      headers: {
        origin: mode === "origin" ? "https://outside.invalid" : fixture.server.url.origin,
      },
      body: new URLSearchParams({
        id: mode === "missing" ? crypto.randomUUID() : fixture.record.id,
        requestKey: crypto.randomUUID(),
      }),
      redirect: "manual",
    });
    await response.body?.cancel();
    return {
      status: response.status,
      state: (await fixture.catalog.runs.read(fixture.identity, { id: fixture.record.id })).state,
    };
  });
}
