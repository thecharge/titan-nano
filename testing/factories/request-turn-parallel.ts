import { strict as assert } from "node:assert";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  ApprovalLevel,
  Backend,
  DashboardHeader,
  DashboardPolicy,
  DashboardStream,
  ErrorCode,
  ExecutionPhase,
  HttpHeader,
  LocalServer,
  Packaging,
  RequestDecision,
  RunAction,
  RunEventKind,
  RunFile,
  RunStatus,
  SdkDelivery,
  ServerRoute,
  ServerRunFixture,
  StepStatus,
  VendorFixture,
  WorkspaceModeSetting,
} from "@titan/constants";
import { DashboardMessage } from "@titan/messages";
import { readAddress } from "@titan/server";
import { createRunClient } from "@titan/server/client";
import { createRequestClient } from "@titan/server/requests";
import { vendorRecoveryWorkflow } from "@titan/test-factories";
import { waitUntil } from "@titan/test-framework";
import { withTemporaryDirectory } from "@titan/test-framework/files";
import {
  EventPageSchema,
  type Run,
  type RunEventView,
  RunSchema,
  type SdkProbePaths,
  WorkflowSchema,
} from "@titan/types";
import { runCliCommand, stopCommand } from "../support/command.ts";
import { duplicateRequestContinuation } from "../support/request-continuation.ts";
import { projectionMatches } from "../support/request-projection.ts";
import { preparePlanProject } from "./sdk-plan.ts";
import { serverReady, spawnServer } from "./server-process.ts";
import { bearer } from "./server-startup.ts";

async function requireNativeHandoffs(root: string, checker: boolean) {
  const file = resolve(root, Packaging.VendorStubs, "native-task.mjs");
  const source = await readFile(file, "utf8");
  await writeFile(
    file,
    Buffer.from(`${source.replace("export async function nativeTask(", "async function baseNativeTask(")}
import { deepStrictEqual } from "node:assert";

export async function nativeTask(task, tools, prompt, cwd, writable) {
  if (task === "receive_codex") {
    deepStrictEqual(JSON.parse(prompt).inputs, { accepted: true });
    task = ${JSON.stringify(checker ? "complete" : "request_turn")};
  }
  if (task === "receive_claude") {
    deepStrictEqual(JSON.parse(prompt).inputs, { turns: ${checker ? 1 : 2} });
    task = "complete";
  }
  return baseNativeTask(task, tools, prompt, cwd, writable);
}
`),
  );
}

async function waitingRun(
  cli: string,
  home: string,
  project: string,
  workflow: string,
  id: string,
  client = "parallel-scripts",
  backend: Backend = Backend.Codex,
) {
  const run = RunSchema.parse(
    await runCliCommand(cli, home, [
      "run",
      workflow,
      "--project",
      project,
      "--detach",
      "--backend",
      backend,
      "--client-id",
      client,
      "--submission-id",
      id,
    ]),
  );
  const runs = createRunClient(home);
  assert.ok(
    await waitUntil(
      () => runs.get(run.run_id).then(({ state }) => state === RunStatus.Waiting),
      SdkDelivery.SettleAttempts,
      SdkDelivery.PollMilliseconds,
    ),
  );
  return RunSchema.parse(await runs.get(run.run_id));
}

async function* watchRun(home: string, run: Run, after: number) {
  const address = await readAddress(home);
  const response = await fetch(
    new URL(`${LocalServer.Runs}/${run.run_id}/${ServerRoute.Stream}`, address.url),
    {
      headers: {
        [HttpHeader.Authorization]: bearer(address.token),
        [DashboardHeader.LastEventId]: String(after),
      },
      signal: AbortSignal.timeout(SdkDelivery.DaemonTimeout),
    },
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get(DashboardHeader.ContentType), DashboardPolicy.EventStream);
  assert.ok(response.body);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const boundary = ServerRunFixture.FrameBoundary;
  let buffer = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return;
      buffer += decoder.decode(chunk.value, { stream: true });
      const frames = buffer.split(boundary);
      buffer = frames.pop() ?? "";
      yield* frames.filter((frame) => `${frame}${boundary}` !== DashboardStream.KeepAlive);
    }
  } finally {
    await reader.cancel();
  }
}

async function expectFrames(watch: ReturnType<typeof watchRun>, events: RunEventView[]) {
  for (const event of events) {
    const frame = await watch.next();
    assert.equal(frame.done, false);
    const expected = DashboardMessage.Frame(
      event.id,
      DashboardStream.EventName,
      JSON.stringify(event),
    );
    assert.equal(`${frame.value}${ServerRunFixture.FrameBoundary}`, expected);
  }
}

async function saveWatch(home: string, run: Run, count: number) {
  const history = await createRunClient(home).events(run.run_id);
  assert.equal(history.has_more, false);
  assert.equal(history.next_cursor, run.version);
  assert.ok(history.events.length > count);
  const prefix = history.events.slice(0, count);
  const watch = watchRun(home, run, 0);
  try {
    await expectFrames(watch, prefix);
  } finally {
    await watch.return(undefined);
  }
  const cursor = prefix.at(-1)?.id;
  assert.ok(cursor);
  return { cursor, history };
}

async function nativeRequest(home: string, run: Run) {
  const { requests } = await createRequestClient(home).list({ run_id: run.run_id });
  assert.equal(requests.length, 1);
  const request = requests[0]?.request;
  assert.ok(request);
  assert.equal(request.answer, null);
  const phase = run.nodes.deliver?.phases[ExecutionPhase.Worker];
  assert.ok(phase?.session_id);
  assert.ok(phase.execution_id);
  assert.equal(phase.executions, 1);
  assert.equal(request.run_id, run.run_id);
  assert.deepEqual(request.origin, {
    client_id: run.client_id,
    harness_session_id: phase.session_id,
    execution: {
      step_id: "deliver",
      phase: ExecutionPhase.Worker,
      attempt: 1,
      execution_id: phase.execution_id,
    },
  });
  return request;
}

async function finishNativeRun(
  home: string,
  cli: string,
  waiting: Run,
  request: Awaited<ReturnType<typeof nativeRequest>>,
  decision: RequestDecision,
  watch: ReturnType<typeof watchRun>,
) {
  const runs = createRunClient(home);
  const requests = createRequestClient(home);
  const runId = waiting.run_id;
  await requests.answer(
    {
      run_id: runId,
      request_id: request.request_id,
      version: request.version,
      client_id: "cross-run-reviewer",
      reason: "Reviewed request turn",
      decision,
    },
    ApprovalLevel.Main,
  );
  await runCliCommand(cli, home, ["resume", runId]);
  assert.ok(
    await waitUntil(
      () => runs.get(runId).then(({ state }) => state === RunStatus.Passed),
      SdkDelivery.SettleAttempts,
      SdkDelivery.PollMilliseconds,
    ),
  );
  const passed = RunSchema.parse(await runs.get(runId));
  const phase = passed.nodes.deliver?.phases[ExecutionPhase.Worker];
  assert.equal(phase?.session_id, request.origin.harness_session_id);
  assert.equal(phase?.executions, 2);
  assert.equal(phase?.retries, 0);
  assert.equal(passed.nodes.deliver?.attempt, 1);
  const work = passed.nodes.deliver?.work;
  assert.ok(work);
  const received = JSON.parse(
    await readFile(resolve(work, VendorFixture.StateDirectory, "request-answers.json"), "utf8"),
  );
  const answered = await requests.get(runId, request.request_id);
  assert.equal(answered.answer?.decision, decision);
  assert.deepEqual(received, [
    { request_id: request.request_id, kind: request.kind, answer: answered.answer },
  ]);
  const tail = await runs.events(runId, { after: waiting.version });
  assert.equal(tail.has_more, false);
  assert.equal(tail.next_cursor, passed.version);
  await expectFrames(watch, tail.events);
}

async function crossRunWatches(
  home: string,
  cli: string,
  first: Run,
  second: Run,
  wrongRun: boolean,
  repeatedId: string | undefined,
  olderFirst: boolean,
  children: ReturnType<typeof spawnServer>[],
) {
  const runs = createRunClient(home);
  const requests = createRequestClient(home);
  const firstRequest = await nativeRequest(home, first);
  const secondRequest = await nativeRequest(home, second);
  assert.deepEqual(firstRequest.scope, secondRequest.scope);
  assert.equal(firstRequest.kind, secondRequest.kind);
  if (repeatedId) {
    assert.equal(firstRequest.request_id, repeatedId);
    assert.equal(secondRequest.request_id, repeatedId);
  } else {
    assert.notEqual(firstRequest.request_id, secondRequest.request_id);
  }
  assert.notEqual(first.run_id, second.run_id);
  assert.notEqual(
    firstRequest.origin.execution?.execution_id,
    secondRequest.origin.execution?.execution_id,
  );
  assert.notEqual(firstRequest.origin.harness_session_id, secondRequest.origin.harness_session_id);
  const firstSaved = await saveWatch(home, first, 7);
  const secondSaved = await saveWatch(home, second, 3);
  const original = children.at(-1);
  assert.ok(original);
  await stopCommand(original);
  const replacement = spawnServer(home, cli, SdkDelivery.DaemonTimeout);
  children.push(replacement);
  assert.ok(await waitUntil(() => serverReady(home, replacement.pid)));
  assert.deepEqual(await runs.get(first.run_id), first);
  assert.deepEqual(await runs.get(second.run_id), second);
  assert.deepEqual(await requests.get(first.run_id, firstRequest.request_id), firstRequest);
  assert.deepEqual(await requests.get(second.run_id, secondRequest.request_id), secondRequest);
  const firstWatch = watchRun(home, first, firstSaved.cursor);
  const secondWatch = watchRun(home, second, secondSaved.cursor);
  try {
    await expectFrames(
      firstWatch,
      firstSaved.history.events.filter(({ id }) => id > firstSaved.cursor),
    );
    await expectFrames(
      secondWatch,
      secondSaved.history.events.filter(({ id }) => id > secondSaved.cursor),
    );
    if (wrongRun) {
      await assert.rejects(
        requests.answer(
          {
            run_id: first.run_id,
            request_id: secondRequest.request_id,
            version: secondRequest.version,
            client_id: "cross-run-reviewer",
            reason: "Reviewed request turn",
            decision: RequestDecision.Deny,
          },
          ApprovalLevel.Main,
        ),
        { code: ErrorCode.RequestNotFound },
      );
      assert.deepEqual(await requests.get(first.run_id, firstRequest.request_id), firstRequest);
      assert.deepEqual(await requests.get(second.run_id, secondRequest.request_id), secondRequest);
    }
    const older = {
      run: first,
      request: firstRequest,
      decision: RequestDecision.Approve,
      watch: firstWatch,
    };
    const newer = {
      run: second,
      request: secondRequest,
      decision: RequestDecision.Deny,
      watch: secondWatch,
    };
    const [selected, peer] = olderFirst ? [older, newer] : [newer, older];
    await finishNativeRun(
      home,
      cli,
      selected.run,
      selected.request,
      selected.decision,
      selected.watch,
    );
    assert.deepEqual(await runs.get(peer.run.run_id), peer.run);
    assert.deepEqual(await nativeRequest(home, peer.run), peer.request);
    const peerWork = peer.run.nodes.deliver?.work;
    assert.ok(peerWork);
    const peerAnswers = Bun.file(
      resolve(peerWork, VendorFixture.StateDirectory, "request-answers.json"),
    );
    assert.equal(await peerAnswers.exists(), false);
    await finishNativeRun(home, cli, peer.run, peer.request, peer.decision, peer.watch);
  } finally {
    await firstWatch.return(undefined);
    await secondWatch.return(undefined);
  }
}

async function daemonWithRepeatedRequestId(root: string, cli: string, client: string, id: string) {
  const entry = resolve(root, "repeat-request-id-at-creation.ts");
  await writeFile(
    entry,
    `import { strict as assert } from "node:assert";
import { RequestLedger } from ${JSON.stringify(resolve("packages/requests/src/index.ts"))};
import { runEntry } from ${JSON.stringify(cli)};
const openTurn = RequestLedger.prototype.openTurn;
const runs = new Set();
RequestLedger.prototype.openTurn = function (runId, inputs, publish) {
  if (inputs[0]?.origin.client_id !== ${JSON.stringify(client)}) {
    return openTurn.call(this, runId, inputs, publish);
  }
  assert.equal(inputs.length, 1);
  assert.ok(runs.size < 2 && !runs.has(runId));
  runs.add(runId);
  return openTurn.call(this, runId, [{ ...inputs[0], request_id: ${JSON.stringify(id)} }], publish);
};
process.exitCode = await runEntry(process.argv.slice(2));`,
  );
  return entry;
}

export async function requestTurnCrossRun(reverse: boolean, wrongRun: boolean, repeatId = false) {
  return withTemporaryDirectory(async (root) => {
    const cli = resolve("apps/cli/src/main.ts");
    const { home, project } = await preparePlanProject(root, resolve("testing/fixtures/vendors"));
    const base = vendorRecoveryWorkflow("complete");
    const plan = resolve(root, "cross-run-turns.yaml");
    await writeFile(
      plan,
      Buffer.from(
        JSON.stringify({
          ...base,
          personas: {
            ...base.personas,
            worker: { ...base.personas.worker, request_turns: true },
          },
          steps: base.steps.map((step) => ({
            ...step,
            do: { ...step.do, task: "request_turn" },
          })),
          workspace: { mode: WorkspaceModeSetting.Isolated },
        }),
      ),
    );
    const client = "cross-run-turns";
    const repeatedId = repeatId ? "repeated-local-request-id" : undefined;
    const daemon = repeatedId
      ? await daemonWithRepeatedRequestId(root, cli, client, repeatedId)
      : cli;
    const server = spawnServer(home, daemon, SdkDelivery.DaemonTimeout);
    const children = [server];
    const claudeFirst = reverse && !repeatId;
    try {
      assert.ok(await waitUntil(() => serverReady(home, server.pid)));
      const first = await waitingRun(
        cli,
        home,
        project,
        plan,
        "first",
        client,
        claudeFirst ? Backend.Claude : Backend.Codex,
      );
      const second = await waitingRun(
        cli,
        home,
        project,
        plan,
        "second",
        client,
        claudeFirst ? Backend.Codex : Backend.Claude,
      );
      await crossRunWatches(
        home,
        cli,
        first,
        second,
        wrongRun,
        repeatedId,
        repeatId && reverse,
        children,
      );
      return true;
    } finally {
      for (const child of children) await stopCommand(child);
    }
  });
}

async function verifyScriptReplay(
  root: string,
  home: string,
  project: string,
  cli: string,
  children: ReturnType<typeof spawnServer>[],
  nativeRun: string,
) {
  const workflow = resolve(root, "identical-scripts.yaml");
  await writeFile(
    workflow,
    Buffer.from(
      JSON.stringify({
        ...vendorRecoveryWorkflow("complete"),
        workspace: { mode: WorkspaceModeSetting.Isolated },
        steps: [
          {
            id: "deliver",
            do: { script: "printf identity" },
            falsify: [{ persona: "checker", task: "complete" }],
          },
        ],
      }),
    ),
  );
  const runs = createRunClient(home);
  const requests = createRequestClient(home);
  const { run_id: first } = await waitingRun(cli, home, project, workflow, "first");
  const firstPage = await requests.list({ run_id: first });
  const firstRequest = firstPage.requests[0]?.request;
  assert.ok(firstRequest);
  const answer = {
    run_id: first,
    request_id: firstRequest.request_id,
    version: firstRequest.version,
    client_id: "script-reviewer",
    reason: "Reviewed fixture command",
    decision: RequestDecision.Approve,
  };
  await requests.answer(answer, ApprovalLevel.Human);
  assert.ok(await waitUntil(() => runs.get(first).then(({ state }) => state === RunStatus.Passed)));
  const firstEvents = await runs.events(first);
  assert.ok(firstEvents.events.some(({ type }) => type === RunEventKind.ScriptStarted));
  const { run_id: second } = await waitingRun(cli, home, project, workflow, "second");
  const secondPage = await requests.list({ run_id: second });
  const secondRequest = secondPage.requests[0]?.request;
  assert.ok(secondRequest);
  assert.equal(secondRequest.answer, null);
  const { arguments: firstArgs, ...firstScope } = firstRequest.scope;
  const { arguments: secondArgs, ...secondScope } = secondRequest.scope;
  assert.deepEqual(secondScope, firstScope);
  assert.equal(secondRequest.kind, firstRequest.kind);
  for (const [runId, args] of [
    [first, firstArgs],
    [second, secondArgs],
  ] as const) {
    const run = await runs.get(runId);
    assert.deepEqual(args, [
      "printf identity",
      resolve(run.root, RunFile.Steps, "deliver", `${RunFile.AttemptPrefix}1`, RunFile.Work),
      ExecutionPhase.Worker,
      "1",
    ]);
  }
  assert.notEqual(secondArgs[1], firstArgs[1]);
  assert.notEqual(secondRequest.request_id, firstRequest.request_id);
  const approvedPage = await requests.list({ run_id: first });
  assert.equal(approvedPage.requests[0]?.request.answer?.decision, RequestDecision.Approve);
  await assert.rejects(requests.answer({ ...answer, run_id: second }, ApprovalLevel.Human), {
    code: ErrorCode.RequestNotFound,
  });
  const nativePage = await requests.list({ run_id: nativeRun });
  const nativeRequest = nativePage.requests[0]?.request;
  assert.ok(nativeRequest);
  await assert.rejects(
    requests.answer(
      {
        ...answer,
        run_id: second,
        request_id: nativeRequest.request_id,
        version: nativeRequest.version,
      },
      ApprovalLevel.Human,
    ),
    { code: ErrorCode.RequestNotFound },
  );
  assert.deepEqual(await requests.list({ run_id: nativeRun }), nativePage);
  assert.deepEqual(await requests.list({ run_id: first }), approvedPage);
  assert.deepEqual(await requests.list({ run_id: second }), secondPage);
  assert.equal((await runs.get(second)).state, RunStatus.Waiting);
  const waitingEvents = await runs.events(second);
  assert.ok(!waitingEvents.events.some(({ type }) => type === RunEventKind.ScriptStarted));
  await requests.answer(
    {
      ...answer,
      run_id: second,
      request_id: secondRequest.request_id,
      version: secondRequest.version,
    },
    ApprovalLevel.Human,
  );
  assert.ok(
    await waitUntil(() => runs.get(second).then(({ state }) => state === RunStatus.Passed)),
  );
  const secondApprovedPage = await requests.list({ run_id: second });
  assert.equal(secondApprovedPage.requests[0]?.request.answer?.decision, RequestDecision.Approve);
  const secondEvents = await runs.events(second);
  assert.deepEqual(
    secondEvents.events
      .filter(({ type }) => type === RunEventKind.ScriptStarted)
      .map(({ data }) => Reflect.get(Object(Reflect.get(Object(data), "data")), "request_id")),
    [secondRequest.request_id],
  );
  const previous = children.at(-1);
  assert.ok(previous);
  previous.kill("SIGKILL");
  await previous.exited;
  const restarted = spawnServer(home, cli, SdkDelivery.DaemonTimeout);
  children.push(restarted);
  assert.ok(await waitUntil(() => serverReady(home, restarted.pid)));
  assert.deepEqual(await requests.list({ run_id: first }), approvedPage);
  assert.deepEqual(await requests.list({ run_id: second }), secondApprovedPage);
  for (const history of [firstEvents, secondEvents]) {
    assert.equal(history.has_more, false);
    assert.equal(history.after, 0);
    const ids = history.events.map(({ id }) => id);
    assert.ok(ids.includes(2));
    for (const cutoff of history.run_id === first ? [2, 1] : [1, 2]) {
      const replay = EventPageSchema.parse(
        await runCliCommand(cli, home, ["events", history.run_id, "--after", String(cutoff)]),
      );
      assert.equal(replay.run_id, history.run_id);
      assert.equal(replay.after, cutoff);
      assert.equal(replay.has_more, false);
      assert.deepEqual(
        replay.events.map(({ id }) => id),
        ids.filter((id) => id > cutoff),
      );
      assert.deepEqual(
        replay.events,
        history.events.filter(({ id }) => id > cutoff),
      );
    }
  }
}

export async function requestTurnParallel(
  checker: boolean,
  pending: boolean,
  paths: SdkProbePaths = {},
) {
  return withTemporaryDirectory(async (root) => {
    const { home, project } = await preparePlanProject(
      root,
      paths.vendors ?? resolve("testing/fixtures/vendors"),
    );
    await requireNativeHandoffs(root, checker);
    const children: ReturnType<typeof spawnServer>[] = [];
    const key = checker ? `${ExecutionPhase.FalsifierPrefix}0` : ExecutionPhase.Worker;
    try {
      const first = spawnServer(home, paths.cli, SdkDelivery.DaemonTimeout);
      children.push(first);
      assert.ok(await waitUntil(() => serverReady(home, first.pid)));
      const base = vendorRecoveryWorkflow("complete");
      const target = base.steps[0];
      assert.ok(target);
      const workflow = WorkflowSchema.parse({
        ...base,
        steps: undefined,
        personas: {
          codex: { ...base.personas.worker, backend: Backend.Codex, request_turns: true },
          claude: {
            ...base.personas.worker,
            backend: Backend.Claude,
            request_turns: true,
            inputs: { accepted: { type: "boolean" } },
          },
          join: {
            ...base.personas.worker,
            backend: Backend.Codex,
            request_turns: true,
            inputs: { turns: { type: "integer" } },
          },
          codexCheck: { ...base.personas.checker, backend: Backend.Codex, request_turns: true },
          claudeCheck: { ...base.personas.checker, backend: Backend.Claude, request_turns: true },
        },
        graph: {
          nodes: ["seed", "left", "right", "join"].map((id) => {
            const asking = id === "left" || id === "right";
            const codex = id !== "right";
            const task = asking && !checker ? "request_turn" : "complete";
            return {
              ...target,
              id,
              needs: id === "seed" ? [] : id === "join" ? ["left", "right"] : ["seed"],
              inputs:
                id === "right"
                  ? { accepted: "seed.ok" }
                  : id === "join"
                    ? { turns: "right.turn" }
                    : {},
              do: {
                persona: id === "join" ? "join" : codex ? "codex" : "claude",
                task: id === "right" ? "receive_codex" : id === "join" ? "receive_claude" : task,
              },
              falsify: [
                {
                  persona: codex ? "codexCheck" : "claudeCheck",
                  task: asking && checker ? "request_turn" : "complete",
                },
              ],
            };
          }),
        },
        limits: { max_parallel: 2 },
      });
      const runs = createRunClient(home);
      const requests = createRequestClient(home);
      const cli = paths.cli ?? resolve("apps/cli/src/main.ts");
      const plan = resolve(root, "parallel-turns.yaml");
      await writeFile(plan, Buffer.from(JSON.stringify(workflow)));
      const run = RunSchema.parse(
        await runCliCommand(cli, home, [
          "run",
          plan,
          "--project",
          project,
          "--detach",
          "--backend",
          Backend.Codex,
          "--client-id",
          "parallel-turns",
          "--submission-id",
          "parallel-turns",
        ]),
      );
      assert.ok(
        await waitUntil(
          async () => (await runs.get(run.run_id)).state === RunStatus.Waiting,
          SdkDelivery.SettleAttempts,
          SdkDelivery.PollMilliseconds,
        ),
      );
      const waiting = RunSchema.parse(await runs.get(run.run_id));
      assert.equal(waiting.nodes.seed?.state, StepStatus.Passed);
      assert.equal(waiting.nodes.join?.state, StepStatus.Pending);
      assert.equal(waiting.nodes.left?.state, StepStatus.Waiting);
      assert.equal(waiting.nodes.right?.state, StepStatus.Waiting);
      const page = await requests.list({ run_id: run.run_id });
      assert.equal(page.requests.length, 2);
      await projectionMatches(
        waiting,
        page.requests.map((entry) => entry.request),
      );
      assert.equal(
        new Set(page.requests.map(({ request }) => request.origin.harness_session_id)).size,
        2,
      );
      if (pending) {
        await runs.control(run.run_id, RunAction.Resume);
        assert.ok(
          await waitUntil(
            async () => (await runs.get(run.run_id)).state === RunStatus.Waiting,
            SdkDelivery.SettleAttempts,
            SdkDelivery.PollMilliseconds,
          ),
        );
        const retained = RunSchema.parse(await runs.get(run.run_id));
        assert.equal(retained.nodes.left?.phases[key]?.executions, 1);
        assert.equal(retained.nodes.right?.phases[key]?.executions, 1);
        assert.deepEqual(await requests.list({ run_id: run.run_id }), page);
      }
      const order = checker ? ["right", "left"] : ["left", "right"];
      for (const [index, id] of order.entries()) {
        const request = page.requests.find(
          (item) => item.request.origin.execution?.step_id === id,
        )?.request;
        assert.ok(request);
        const decision = index === 0 ? RequestDecision.Deny : RequestDecision.Approve;
        assert.equal(request.origin.harness_session_id, waiting.nodes[id]?.phases[key]?.session_id);
        await requests.answer(
          {
            run_id: run.run_id,
            request_id: request.request_id,
            version: request.version,
            client_id: "parallel-reviewer",
            reason: "Reviewed request turn",
            decision,
          },
          ApprovalLevel.Main,
        );
        await duplicateRequestContinuation(
          waiting,
          id,
          key,
          home,
          paths.cli ?? resolve("apps/cli/src/main.ts"),
          id === "right" ? Backend.Claude : Backend.Codex,
        );
        const expected = index === 0 ? RunStatus.Waiting : RunStatus.Passed;
        assert.ok(
          await waitUntil(
            async () => (await runs.get(run.run_id)).state === expected,
            SdkDelivery.SettleAttempts,
            SdkDelivery.PollMilliseconds,
          ),
        );
        const settled = RunSchema.parse(await runs.get(run.run_id));
        assert.equal(settled.nodes[id]?.state, StepStatus.Passed);
        assert.equal(
          settled.nodes[id]?.phases[key]?.session_id,
          waiting.nodes[id]?.phases[key]?.session_id,
        );
        assert.equal(settled.nodes[id]?.phases[key]?.executions, 2);
        assert.equal(settled.nodes[id]?.phases[key]?.retries, 0);
        assert.equal(settled.nodes[id]?.attempt, 1);
        assert.deepEqual(settled.nodes[id]?.evidence, []);
        const work = waiting.nodes[id]?.work;
        assert.ok(work);
        const cwd = checker ? resolve(work, "..", "review-0") : work;
        const received = JSON.parse(
          await readFile(
            resolve(cwd, VendorFixture.StateDirectory, "request-answers.json"),
            "utf8",
          ),
        );
        const answered = await requests.get(run.run_id, request.request_id);
        assert.equal(answered.answer?.decision, decision);
        assert.deepEqual(received, [
          { request_id: request.request_id, kind: request.kind, answer: answered.answer },
        ]);
        await projectionMatches(
          settled,
          page.requests
            .filter((entry) => index === 0 && entry.request.origin.execution?.step_id === order[1])
            .map((entry) => entry.request),
        );
        if (index === 0) {
          const other = order[1];
          assert.ok(other);
          assert.equal(settled.nodes[other]?.state, StepStatus.Waiting);
          assert.equal(settled.nodes[other]?.phases[key]?.executions, 1);
          assert.equal(settled.nodes.join?.state, StepStatus.Pending);
          const retained = await requests.list({ run_id: run.run_id });
          first.kill("SIGKILL");
          await first.exited;
          const second = spawnServer(home, paths.cli, SdkDelivery.DaemonTimeout);
          children.push(second);
          assert.ok(await waitUntil(() => serverReady(home, second.pid)));
          assert.deepEqual(await runs.get(run.run_id), settled);
          assert.deepEqual(await requests.list({ run_id: run.run_id }), retained);
        }
      }
      const completed = RunSchema.parse(await runs.get(run.run_id));
      const usage = await runs.usage(run.run_id);
      assert.equal(usage.executions, 10);
      assert.equal(usage.reported_executions, 10);
      assert.equal(usage.unreported_executions, 0);
      assert.deepEqual(usage.known, { input_tokens: 40, output_tokens: 20, cost_usd: 0 });
      assert.deepEqual(usage.complete, {
        input_tokens: true,
        output_tokens: true,
        cost_usd: false,
      });
      for (const id of ["seed", "left", "right", "join"]) {
        assert.equal(completed.nodes[id]?.state, StepStatus.Passed);
        assert.equal(
          completed.nodes[id]?.phases[ExecutionPhase.Worker]?.executions,
          !checker && (id === "left" || id === "right") ? 2 : 1,
        );
      }
      const events = await runs.events(run.run_id);
      assert.equal(
        events.events.filter((event) => event.type === RunEventKind.RequestTurnOpened).length,
        2,
      );
      assert.ok(completed.artifacts);
      assert.equal(
        await readFile(resolve(completed.artifacts, "DELIVERED.txt"), "utf8"),
        "Delivered by SDK stub",
      );
      assert.equal(
        await readFile(resolve(project, "source.txt"), "utf8"),
        "Original project content",
      );
      if (!checker && !pending)
        await verifyScriptReplay(root, home, project, cli, children, run.run_id);
      return true;
    } finally {
      for (const child of children) {
        if (child.exitCode === null) child.kill("SIGKILL");
        await child.exited;
      }
    }
  });
}
