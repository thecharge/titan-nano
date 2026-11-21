import { strict as assert } from "node:assert";
import { cp, readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  AgentTool,
  ApprovalLevel,
  Backend,
  BoardFile,
  ConfigFile,
  ExecutionPhase,
  FileAccessMode,
  IoLimit,
  Packaging,
  ProcessSignal,
  RequestDecision,
  RunAction,
  RunEventKind,
  RunFile,
  RunStatus,
  SdkProcessFixture,
  StepStatus,
  VendorFixture,
  WorkspaceModeSetting,
} from "@titan/constants";
import { hash } from "@titan/core";
import { createRunClient } from "@titan/server/client";
import { createRequestClient } from "@titan/server/requests";
import { readFileBytes } from "@titan/streams";
import { vendorRecoveryWorkflow } from "@titan/test-factories";
import { waitUntil } from "@titan/test-framework";
import { withTemporaryDirectory } from "@titan/test-framework/files";
import {
  type BackendId,
  FileAccessClaimSchema,
  type Run,
  RunEventSchema,
  RunSchema,
  type SdkProbePaths,
} from "@titan/types";
import { validateWorkflow } from "@titan/workflow";
import { stopCommand } from "../support/command.ts";
import { assertCandidatePhases, replaceCandidate } from "./candidate-commitment.ts";
import { prepareSdkProject } from "./sdk-process.ts";
import { serverReady, spawnServer } from "./server-process.ts";
import { prepareVendorFixtures } from "./vendor-fixtures.ts";

async function candidateVendor(
  root: string,
  survivors: number[],
  live: boolean,
  scopeContention = false,
  preparedVendors?: string,
) {
  const vendors = resolve(root, "vendors");
  if (preparedVendors) await cp(preparedVendors, vendors, { recursive: true });
  else await prepareVendorFixtures(resolve(Packaging.VendorSources), vendors);
  const path = resolve(vendors, VendorFixture.Codex);
  const source = await readFile(path, "utf8");
  const stub = (scopeContention ? scopeContentionVendor(source, resolve(root, "project")) : source)
    .replace('["ok", "verdict", "result"]', '["ok", "verdict", "result", "winner"]')
    .replace(
      "const fallback = resultSchema.properties.verdict",
      `const record = JSON.parse(raw);
      const fallback = resultSchema.properties.winner
        ? (() => {
          if (JSON.stringify(record.candidate.map(({result}) => result.marker)) !==
            JSON.stringify(["part-0.1", "part-1.1"])) throw new Error("Wrong judge inputs");
          return { winner: "B", reason: "B is preferred" };
        })()
        : resultSchema.properties.verdict`,
    )
    .replace(
      'task === "native_project_refused"',
      `!record.inputs.expected && !${JSON.stringify(survivors.map((index) => `part-${index}.1`))}.includes(record.candidate.result.marker.split(":").at(-1))`,
    )
    .replace(
      "marker: cwd, turn:",
      "marker: record.candidate_id ?? record.inputs.expected ?? cwd, turn:",
    )
    .replace(
      "else if (!resultSchema.properties.verdict && writable)",
      live
        ? `else if (writable && !resultSchema.properties.verdict && JSON.parse(raw).candidate_id) {
          const record = JSON.parse(raw);
          if (cwd !== ${JSON.stringify(resolve(root, "project"))})
            throw new Error("Candidate worker did not run in the live project");
          if (scopedPaths?.["orders.ts"] !== "write" || !record.candidate_id)
            throw new Error("Missing scoped candidate writer");
          if ((await readFile(join(cwd, "orders.ts"), "utf8")) !== "original")
            throw new Error("Previous candidate was not restored");
          if (!nativeTools) throw new Error("Expected a candidate execution binding");
          await nativeTools.candidateFile(record.candidate_id);
        } else if (resultSchema.properties.verdict && !JSON.parse(raw).inputs.expected) {
          const marker = JSON.parse(raw).candidate.result.marker;
          if ((await readFile(join(cwd, "orders.ts"), "utf8")) !== marker)
            throw new Error("Review received the wrong candidate bytes");
        } else if (false)`
        : "else if (!resultSchema.properties.verdict && writable)",
    )
    .replace(
      "const record = JSON.parse(raw);\n      const fallback",
      `const record = JSON.parse(raw);
      if (record.inputs.expected && !resultSchema.properties.verdict) {
        if (cwd !== ${JSON.stringify(resolve(root, "project"))})
          throw new Error("Dependent did not run in the live project");
        const gate = await stateFile(cwd, "candidate-dependency");
        for (let attempt = 0; attempt < 600 && !(await Bun.file(gate).exists()); attempt++)
          await Bun.sleep(10);
        if ((await readFile(join(cwd, "orders.ts"), "utf8")) !== "outside")
          throw new Error("Expected the live tree to have changed");
        await nativeTools.candidateFile(null, record.inputs.expected);
      }
      if (record.inputs.expected && resultSchema.properties.verdict) {
        if (record.candidate.marker !== record.inputs.expected)
          throw new Error("Dependent did not return the selected marker");
        if ((await readFile(join(cwd, "orders.ts"), "utf8")) !== "outside")
          throw new Error("Dependent review did not see the outside bytes");
      }
      const fallback`,
    );
  assert.notEqual(stub, source);
  await writeFile(path, stub);
  return vendors;
}

function scopeContentionVendor(source: string, project: string) {
  return source
    .replace(
      "await nativeTask(task, nativeTools, raw, cwd, writable)",
      'await nativeTask(task.startsWith("scope-") ? "complete" : task, nativeTools, raw, cwd, writable)',
    )
    .replace(
      "else if (!resultSchema.properties.verdict && writable)",
      `else if (task.startsWith("scope-")) {
        if (cwd !== ${JSON.stringify(project)}) throw new Error("Candidate did not run in the live project");
        const record = JSON.parse(raw);
        const path = task === "scope-independent" ? "inventory.ts" : "orders.ts";
        if (resultSchema.properties.verdict) {
          if ((await readFile(join(cwd, path), "utf8")) !== record.candidate.result.marker)
            throw new Error("Review did not see the live candidate");
        } else {
          if (scopedPaths?.[path] !== "write" || !record.candidate_id || !nativeTools)
            throw new Error("Missing scoped candidate writer");
          const expected = task === "scope-conflict" ? "scope-holder:part-1.1" : "original";
          const marker = task + ":" + record.candidate_id;
          await nativeTools.candidateFile(marker, expected, path);
          if (marker === "scope-holder:part-0.1") {
            await writeFile(await stateFile(cwd, "scope-holder-written"), marker);
            const release = await stateFile(cwd, "scope-holder-release");
            for (let attempt = 0; attempt < 3000 && !(await Bun.file(release).exists()); attempt++)
              await Bun.sleep(10);
            if (!(await Bun.file(release).exists())) throw new Error("Holder was not released");
          }
        }
      } else if (!resultSchema.properties.verdict && writable)`,
    )
    .replace(
      "marker: cwd, turn:",
      'marker: task.startsWith("scope-") ? task + ":" + JSON.parse(raw).candidate_id : cwd, turn:',
    );
}

function candidateScopeProcess(survivors: number[], paths: SdkProbePaths) {
  return withTemporaryDirectory(async (root) => {
    const vendors = await candidateVendor(root, survivors, true, true, paths.vendors);
    const { home, project } = await prepareSdkProject(
      root,
      Backend.Codex,
      0,
      false,
      vendors,
      undefined,
      WorkspaceModeSetting.Live,
    );
    const configPath = resolve(home, ConfigFile.User);
    const config = JSON.parse(await readFile(configPath, "utf8"));
    config.server.max_resident_runs = 3;
    await writeFile(configPath, JSON.stringify(config));
    await writeFile(resolve(project, "orders.ts"), "original");
    await writeFile(resolve(project, "inventory.ts"), "original");
    const digest = paths.cli && hash(await readFileBytes(paths.cli, Packaging.BundleMaximumBytes));
    const diagnostics = resolve(root, "daemon.stderr");
    const child = spawnServer(home, paths.cli, SdkProcessFixture.DaemonTimeout, diagnostics);
    try {
      assert.ok(
        await waitUntil(() => serverReady(home, child.pid), SdkProcessFixture.ObserveAttempts),
      );
      const result = await verifyScopeContention(home, project, digest);
      if (paths.cli) {
        assert.ok(await serverReady(home, child.pid));
        assert.equal(hash(await readFileBytes(paths.cli, Packaging.BundleMaximumBytes)), digest);
      }
      return result;
    } catch (error) {
      throw await candidateDispatchFailure(child, diagnostics, error);
    } finally {
      await stopCommand(child);
    }
  });
}

async function submitScopedCandidate(
  client: ReturnType<typeof createRunClient>,
  project: string,
  task: string,
  path: string,
) {
  const { steps, ...base } = vendorRecoveryWorkflow(task);
  const workflow = {
    ...base,
    personas: { ...base.personas, judge: base.personas.checker },
    steps: steps.map((step) => ({
      ...step,
      do: { ...step.do, task },
      files: [path],
      candidates: 2,
      judge: "judge",
      max_attempts: 1,
    })),
  };
  validateWorkflow(workflow);
  return RunSchema.parse(
    await client.submit({
      project,
      workflow,
      backend: Backend.Codex,
      client_id: "candidate-commitment",
      submission_id: task,
    }),
  );
}

async function scopeJournal(run: Run) {
  const journal = await readFile(resolve(run.root, BoardFile.Journal), "utf8");
  return journal
    .slice(0, journal.lastIndexOf("\n") + 1)
    .trimEnd()
    .split("\n")
    .filter(Boolean)
    .map((line) => RunEventSchema.parse(JSON.parse(line)));
}

async function assertScopeWaiting(client: ReturnType<typeof createRunClient>, run: Run) {
  const history = await scopeJournal(run);
  assert.ok(history.some(({ type }) => type === RunEventKind.FileAccessWaiting));
  assert.ok(
    !history.some(({ type }) =>
      [
        RunEventKind.FileAccessAcquired,
        RunEventKind.AttemptStarted,
        RunEventKind.ExecutionStarted,
        RunEventKind.ExecutionDispatching,
      ].some((kind) => kind === type),
    ),
  );
  const current = RunSchema.parse(await client.get(run.run_id));
  assert.deepEqual(current.nodes.deliver?.phases, {});
  assert.equal(current.nodes.deliver?.refutations, 0);
  assert.equal((await client.usage(run.run_id)).executions, 0);
}

async function scopedCandidatePassed(client: ReturnType<typeof createRunClient>, created: Run) {
  let run = created;
  assert.ok(
    await waitUntil(async () => {
      run = RunSchema.parse(await client.get(created.run_id));
      return settledDispatch.includes(run.state);
    }, SdkProcessFixture.ObserveAttempts),
  );
  assert.equal(run.state, RunStatus.Passed, dispatchError(run));
  assert.equal(run.nodes.deliver?.candidate_selection?.kept, 1);
  return run;
}

async function verifyScopeContention(home: string, project: string, digest?: string) {
  const client = createRunClient(home);
  const order = resolve(project, "orders.ts");
  const inventory = resolve(project, "inventory.ts");
  const fixture = resolve(project, ".titan/vendor-fixture");
  const markerPath = resolve(fixture, "scope-holder-written");
  const holder = await submitScopedCandidate(client, project, "scope-holder", "orders.ts");
  const heldBytes = "scope-holder:part-0.1";
  let active = holder;
  const written = await waitUntil(async () => {
    active = RunSchema.parse(await client.get(holder.run_id));
    if (settledDispatch.includes(active.state)) throw new Error(dispatchError(active));
    const marker = Bun.file(markerPath);
    return (await marker.exists()) && (await marker.text()) === heldBytes;
  }, SdkProcessFixture.ObserveAttempts);
  assert.ok(written, `Expected writer marker ${heldBytes}. ${dispatchError(active)}`);
  assert.equal(await readFile(order, "utf8"), heldBytes);
  const holderPhase = active.nodes.deliver?.phases["part-0.1"];
  assert.ok(holderPhase?.execution_id);
  assert.equal(holderPhase.dispatches, 1);
  assert.equal(holderPhase.completed, false);
  const conflict = await submitScopedCandidate(client, project, "scope-conflict", "orders.ts");
  await assertClaimContention(holder, conflict, order);
  await assertScopeWaiting(client, conflict);
  const calls = resolve(fixture, "calls.jsonl");
  assert.equal((await readFile(calls, "utf8")).trim().split("\n").length, 1);

  const independent = await submitScopedCandidate(
    client,
    project,
    "scope-independent",
    "inventory.ts",
  );
  const delivered = await scopedCandidatePassed(client, independent);
  await assertScopedDelivery(client, delivered);
  await assertScopeWaiting(client, conflict);
  assert.equal((await readFile(calls, "utf8")).trim().split("\n").length, 5);
  assert.equal(await readFile(inventory, "utf8"), "scope-independent:part-1.1");
  assert.equal(await readFile(order, "utf8"), heldBytes);
  assert.ok(
    !(await scopeJournal(holder)).some(({ type }) => type === RunEventKind.FileAccessReleased),
  );

  await writeFile(resolve(fixture, "scope-holder-release"), "");
  const released = await scopedCandidatePassed(client, holder);
  const finished = await scopedCandidatePassed(client, conflict);
  if (digest) {
    assert.ok(active.runtime_version);
    for (const run of [active, released, delivered, finished]) {
      assert.equal(run.runtime_build, digest);
      assert.equal(run.runtime_version, active.runtime_version);
    }
  }
  const conflictPhase = finished.nodes.deliver?.phases["part-0.1"];
  assert.ok(conflictPhase?.execution_id && conflictPhase.session_id);
  assert.notEqual(conflictPhase.execution_id, holderPhase.execution_id);
  const holderSession = released.nodes.deliver?.phases["part-0.1"]?.session_id;
  assert.ok(holderSession);
  assert.notEqual(conflictPhase.session_id, holderSession);
  assert.equal(conflictPhase.dispatches, 1);
  assert.equal((await readFile(calls, "utf8")).trim().split("\n").length, 12);
  assert.equal(await readFile(order, "utf8"), "scope-conflict:part-1.1");
  assert.equal(await readFile(inventory, "utf8"), "scope-independent:part-1.1");
  await assertScopeOrder(holder, conflict, independent);
  return true;
}

async function assertScopedDelivery(client: ReturnType<typeof createRunClient>, run: Run) {
  const node = run.nodes.deliver;
  const worker = node?.phases["part-1.1"];
  const reviewer = node?.phases["falsifier-part-1.1.0"];
  assert.ok(node?.snapshot && worker?.candidate_hash && reviewer?.completed);
  assert.equal(worker.completed, true);
  assert.ok(
    (await scopeJournal(run)).some(
      ({ type, data }) =>
        type === RunEventKind.PhaseCaptured &&
        Reflect.get(Object(data), "step_id") === "deliver" &&
        Reflect.get(Object(data), "phase") === "part-1.1" &&
        Reflect.get(Object(data), "execution_id") === worker.execution_id &&
        Reflect.get(Object(data), "candidate_hash") === worker.candidate_hash,
    ),
  );
  assert.equal(node.candidate_selection?.candidates[1]?.survived, true);
  const expected = Buffer.from("scope-independent:part-1.1");
  assert.deepEqual(await readFile(resolve(node.snapshot, "inventory.ts")), expected);
  const inspection = await client.artifacts(run.run_id);
  const file = inspection.files.find(({ path }) => path === "inventory.ts");
  assert.ok(file);
  assert.equal(file.hash, hash(expected));
}

async function assertClaimContention(holder: Run, conflict: Run, path: string) {
  let waiting: unknown;
  assert.ok(
    await waitUntil(async () => {
      waiting = (await scopeJournal(conflict)).find(
        ({ type }) => type === RunEventKind.FileAccessWaiting,
      )?.data;
      return waiting !== undefined;
    }, SdkProcessFixture.ObserveAttempts),
  );
  const claim = FileAccessClaimSchema.parse(
    (await scopeJournal(holder)).find(({ type }) => type === RunEventKind.FileAccessAcquired)?.data,
  );
  const { owners, ...waitingClaim } = Object(waiting);
  const waiter = FileAccessClaimSchema.parse(waitingClaim);
  assert.equal(claim.mode, FileAccessMode.Write);
  assert.deepEqual(claim.paths, [path]);
  assert.equal(claim.run_id, holder.run_id);
  assert.equal(waiter.mode, FileAccessMode.Write);
  assert.deepEqual(waiter.paths, [path]);
  assert.equal(waiter.run_id, conflict.run_id);
  assert.deepEqual(owners, [claim]);
}

async function assertScopeOrder(holder: Run, conflict: Run, independent: Run) {
  const lifecycle = [
    RunEventKind.FileAccessWaiting,
    RunEventKind.FileAccessAcquired,
    RunEventKind.AttemptStarted,
    RunEventKind.ExecutionDispatching,
    RunEventKind.StepPassed,
    RunEventKind.FileAccessReleased,
  ];
  for (const run of [holder, conflict, independent]) {
    const kinds = (await scopeJournal(run)).map(({ type }) => type);
    const observed = [
      ...new Set(kinds.filter((kind) => lifecycle.some((event) => event === kind))),
    ];
    assert.deepEqual(observed, run === conflict ? lifecycle : lifecycle.slice(1));
  }
  const holderRelease = (await scopeJournal(holder)).find(
    ({ type }) => type === RunEventKind.FileAccessReleased,
  );
  const conflictAcquire = (await scopeJournal(conflict)).find(
    ({ type }) => type === RunEventKind.FileAccessAcquired,
  );
  assert.ok(holderRelease && conflictAcquire);
  assert.ok(holderRelease.time <= conflictAcquire.time);
}

export function candidateDispatchProcess(
  survivors: number[],
  kept: number | null,
  capturePending?: boolean,
  scopeContention = false,
  paths: SdkProbePaths = {},
) {
  if (scopeContention) return candidateScopeProcess(survivors, paths);
  return withTemporaryDirectory((root) =>
    observeCandidateDispatch(root, survivors, kept, capturePending),
  );
}

async function observeCandidateDispatch(
  root: string,
  survivors: number[],
  kept: number | null,
  capturePending?: boolean,
) {
  const live = capturePending !== undefined;
  const vendors = await candidateVendor(root, survivors, live);
  const mode = live ? WorkspaceModeSetting.Live : WorkspaceModeSetting.Isolated;
  const { home, project } = await prepareSdkProject(
    root,
    Backend.Codex,
    0,
    false,
    vendors,
    undefined,
    mode,
  );
  if (live) await writeFile(resolve(project, "orders.ts"), "original");
  const diagnostics = resolve(root, "daemon.stderr");
  const cli = capturePending === undefined ? undefined : await checkpointCli(root, capturePending);
  const child = spawnServer(home, cli, SdkProcessFixture.DaemonTimeout, diagnostics);
  try {
    assert.ok(
      await waitUntil(() => serverReady(home, child.pid), SdkProcessFixture.ObserveAttempts),
    );
    const run = await submitCandidateDispatch(home, project, live);
    assert.equal(run.config.value.workspace?.mode, mode);
    assert.equal(run.project, project);
    if (capturePending === undefined) await verifyCandidateDispatch(home, run, survivors, kept);
    else {
      await child.exited;
      assert.equal(child.signalCode, ProcessSignal.Kill);
      await replayCandidateDispatch(home, project, run, capturePending, survivors, kept);
    }
    return true;
  } catch (error) {
    throw await candidateDispatchFailure(child, diagnostics, error);
  } finally {
    await stopCommand(child);
  }
}

async function candidateDispatchFailure(
  child: ReturnType<typeof spawnServer>,
  diagnostics: string,
  error: unknown,
) {
  await stopCommand(child);
  const stderr = await daemonOutput(diagnostics);
  const stdout = await daemonOutput(`${diagnostics}.out`);
  return new Error(
    `Candidate dispatch failed: ${String(error)}\nDaemon stderr:\n${stderr}\nDaemon stdout:\n${stdout}`,
    { cause: error },
  );
}

async function daemonOutput(path: string) {
  try {
    return (await readFileBytes(path, IoLimit.ResponseBytes)).toString();
  } catch (error) {
    return String(error);
  }
}

const settledDispatch = [
  RunStatus.Passed,
  RunStatus.Failed,
  RunStatus.Cancelled,
  RunStatus.TimedOut,
  RunStatus.Blocked,
];

function candidateDispatchWorkflow(live: boolean) {
  const { steps, personas, ...base } = vendorRecoveryWorkflow("complete");
  const deliver = steps.map((step) => ({
    ...step,
    ...(live ? { files: ["orders.ts"] } : {}),
    candidates: 2,
    judge: "judge",
    max_attempts: 1,
  }));
  return {
    ...base,
    personas: {
      ...personas,
      worker: { ...personas.worker, tools: live ? [AgentTool.Read, AgentTool.Write] : [] },
      judge: personas.checker,
      reader: { ...personas.worker, tools: [AgentTool.Read] },
    },
    ...(live
      ? {
          graph: {
            nodes: [
              ...deliver.map((node) => ({ ...node, needs: [] })),
              {
                id: "consume",
                needs: ["deliver"],
                files: ["orders.ts"],
                inputs: { expected: "deliver.marker" },
                do: { persona: "reader", task: "complete" },
                falsify: [{ persona: "checker", task: "complete" }],
              },
            ],
          },
        }
      : { steps: deliver }),
  };
}

async function submitCandidateDispatch(home: string, project: string, live: boolean) {
  const client = createRunClient(home);
  const workflow = candidateDispatchWorkflow(live);
  validateWorkflow(workflow);
  const created = await client.submit({
    project,
    workflow,
    backend: Backend.Codex,
    client_id: "candidate-commitment",
    submission_id: "dispatch",
  });
  return RunSchema.parse(created);
}

async function verifyCandidateDispatch(
  home: string,
  created: Run,
  survivors: number[],
  kept: number | null,
) {
  const client = createRunClient(home);
  const status = kept === null ? RunStatus.Failed : RunStatus.Passed;
  let run = RunSchema.parse(created);
  try {
    await waitUntil(async () => {
      run = RunSchema.parse(await client.get(created.run_id));
      return settledDispatch.includes(run.state);
    }, SdkProcessFixture.ObserveAttempts);
  } catch (error) {
    throw new Error(dispatchError(run), { cause: error });
  }
  if (run.state !== status) {
    const diagnostic = dispatchError(run);
    const history = await client.events(run.run_id).then(
      ({ events }) =>
        JSON.stringify(
          events.filter(({ type }) => type === RunEventKind.StepBlocked).map(({ data }) => data),
        ),
      (error: unknown) => String(error),
    );
    assert.equal(run.state, status, `${diagnostic}. Supplemental history: ${history}`);
  }
  const usage = await client.usage(run.run_id);
  const expected = (survivors.length === 2 ? 5 : 4) + (run.nodes.consume ? 2 : 0);
  assert.equal(usage.executions, expected);
  assert.equal(usage.reported_executions, expected);
  assert.equal(usage.unreported_executions, 0);
  const node = run.nodes.deliver;
  assert.ok(node?.candidate_selection);
  const selection = node.candidate_selection;
  assert.equal(selection.kept, kept);
  assert.deepEqual(
    selection.candidates.filter((candidate) => candidate.survived).map(({ index }) => index),
    survivors,
  );
  assert.deepEqual(
    selection.judgements,
    survivors.length === 2 ? [{ first: 0, second: 1, kept: 1, reason: "B is preferred" }] : [],
  );
  const workers = [node.phases["part-0.1"], node.phases["part-1.1"]];
  assert.deepEqual(
    workers.map((phase) => phase?.dispatches),
    [1, 1],
  );
  assert.equal(new Set(workers.map((phase) => phase?.session_id)).size, 2);
  assert.deepEqual(
    [0, 1].map((index) => node.phases[`falsifier-part-${index}.1.0`]?.dispatches),
    [1, 1],
  );
  assert.equal(node.phases["falsifier-.0.1"]?.dispatches, survivors.length === 2 ? 1 : undefined);
  assert.deepEqual(
    node.output,
    kept === null ? null : { ok: true, marker: `part-${kept}.1`, turn: 1 },
  );
  if (run.nodes.consume) {
    assert.equal(run.nodes.consume.state, StepStatus.Passed);
    assert.deepEqual(run.nodes.consume.changes, {});
    assert.ok(run.nodes.consume.snapshot);
    assert.equal(
      await readFile(resolve(run.nodes.consume.snapshot, "orders.ts"), "utf8"),
      "outside",
    );
    assert.deepEqual(run.nodes.consume.output, { ok: true, marker: "part-1.1", turn: 1 });
    assert.ok(workers.every((phase) => phase?.candidate_hash));
    assert.ok(node.snapshot);
    assert.equal(await readFile(resolve(node.snapshot, "orders.ts"), "utf8"), "part-1.1");
    assert.ok(run.artifacts);
    assert.equal(await readFile(resolve(run.artifacts, "orders.ts"), "utf8"), "part-1.1");
    assert.equal(await readFile(resolve(run.project, "orders.ts"), "utf8"), "outside");
  }
  return true;
}

function checkpointKind(capturePending: boolean) {
  return capturePending ? RunEventKind.PhaseCaptured : RunEventKind.PhaseCompleted;
}

function checkpointPhase(capturePending: boolean) {
  return capturePending ? "part-1.1" : "falsifier-part-1.1.0";
}

async function checkpointCli(root: string, capturePending: boolean) {
  const cli = resolve(root, "checkpoint-cli.ts");
  await writeFile(
    cli,
    `import { RunStore } from ${JSON.stringify(resolve("packages/board/src/index.ts"))};
import { runEntry } from ${JSON.stringify(resolve("apps/cli/src/main.ts"))};
const commit = RunStore.prototype.commit;
RunStore.prototype.commit = async function (run, type, data) {
  await commit.call(this, run, type, data);
  if (type === ${JSON.stringify(checkpointKind(capturePending))} &&
      data?.step_id === "deliver" && data.phase === ${JSON.stringify(checkpointPhase(capturePending))} &&
      data.execution_id === run.nodes.deliver.phases[data.phase].execution_id) {
    process.kill(process.pid, ${JSON.stringify(ProcessSignal.Kill)});
    await new Promise(() => {});
  }
};
process.exitCode = await runEntry(process.argv.slice(2));`,
  );
  return cli;
}

async function replayCandidateDispatch(
  home: string,
  project: string,
  run: Run,
  capturePending: boolean,
  survivors: number[],
  kept: number | null,
) {
  const journal = resolve(run.root, BoardFile.Journal);
  const lines = (await readFile(journal, "utf8")).trimEnd().split("\n");
  const boundary = RunEventSchema.parse(JSON.parse(lines.at(-1) ?? ""));
  const before = boundary.state.nodes.deliver?.phases;
  const key = checkpointPhase(capturePending);
  const phase = before?.[key];
  assert.ok(before && phase?.execution_id);
  assert.equal(boundary.type, checkpointKind(capturePending));
  assert.equal(Reflect.get(Object(boundary.data), "step_id"), "deliver");
  assert.equal(Reflect.get(Object(boundary.data), "phase"), key);
  assert.equal(Reflect.get(Object(boundary.data), "execution_id"), phase.execution_id);
  assert.equal(phase.executions, 1);
  assert.equal(before["falsifier-part-0.1.0"]?.completed, true);
  assert.ok(before["part-1.1"]?.candidate_hash);
  assert.equal(before["part-1.1"]?.capture_pending === true, capturePending);
  assert.equal(before["part-1.1"]?.completed, !capturePending);
  assert.equal(boundary.state.nodes.deliver?.candidate_selection, undefined);
  assert.equal(before["falsifier-part-1.1.0"]?.completed, capturePending ? undefined : true);
  assert.equal(boundary.state.nodes.consume?.input, null);
  assert.equal(await readFile(resolve(project, "orders.ts"), "utf8"), "part-1.1");
  const child = spawnServer(home, undefined, SdkProcessFixture.DaemonTimeout);
  try {
    assert.ok(
      await waitUntil(() => serverReady(home, child.pid), SdkProcessFixture.ObserveAttempts),
    );
    await createRunClient(home).control(run.run_id, RunAction.Resume);
    await changeLiveWinner(home, project, run);
    await verifyCandidateDispatch(home, run, survivors, kept);
    const resumed = RunSchema.parse(await createRunClient(home).get(run.run_id));
    for (const [name, saved] of Object.entries(before)) {
      const phase = resumed.nodes.deliver?.phases[name];
      assert.equal(phase?.completed, true);
      assert.equal(phase?.executions, saved.executions);
      assert.equal(phase?.execution_id, saved.execution_id);
      assert.equal(phase?.session_id, saved.session_id);
    }
  } finally {
    await stopCommand(child);
  }
}

async function changeLiveWinner(home: string, project: string, run: Run) {
  const client = createRunClient(home);
  let input: string | null = null;
  await waitUntil(async () => {
    const snapshot = RunSchema.parse(await client.get(run.run_id));
    if (settledDispatch.includes(snapshot.state)) throw new Error(dispatchError(snapshot));
    input = snapshot.nodes.consume?.input ?? null;
    return input !== null;
  }, SdkProcessFixture.ObserveAttempts);
  assert.ok(input);
  assert.equal(await readFile(resolve(input, "orders.ts"), "utf8"), "part-1.1");
  const path = resolve(project, "orders.ts");
  assert.equal(await readFile(path, "utf8"), "part-1.1");
  await writeFile(path, "outside");
  await writeFile(resolve(project, ".titan/vendor-fixture/candidate-dependency"), "");
}

function dispatchError(run: Run) {
  const phaseErrors = Object.entries(run.nodes.deliver?.phases ?? {}).flatMap(([phase, data]) =>
    data.error ? [[phase, data.error]] : [],
  );
  return `Run ${run.run_id} reached ${run.state} with run error ${JSON.stringify(run.error)} and phase errors ${JSON.stringify(phaseErrors)}`;
}

export function candidateCommitmentProcess(
  backend: BackendId,
  changed: boolean,
  paths: SdkProbePaths = {},
) {
  return withTemporaryDirectory((root) => observeCandidateProcess(root, backend, changed, paths));
}

async function observeCandidateProcess(
  root: string,
  backend: BackendId,
  changed: boolean,
  paths: SdkProbePaths,
) {
  const { home, project } = await prepareSdkProject(root, backend, 1, false, paths.vendors);
  await using resources = new AsyncDisposableStack();
  const first = spawnServer(home, paths.cli, SdkProcessFixture.DaemonTimeout);
  resources.defer(() => stopCommand(first));
  assert.ok(await waitUntil(() => serverReady(home, first.pid), SdkProcessFixture.ObserveAttempts));
  const client = createRunClient(home);
  const workflow = vendorRecoveryWorkflow();
  const created = await client.submit({
    project,
    workflow,
    backend,
    client_id: "candidate-commitment",
    submission_id: "restart",
  });
  assert.ok(
    await waitUntil(
      async () => (await client.get(created.run_id)).state === RunStatus.Blocked,
      SdkProcessFixture.ObserveAttempts,
    ),
  );
  const before = RunSchema.parse(await client.get(created.run_id));
  const node = before.nodes.deliver;
  assert.ok(node?.input);
  assert.equal(node.phases[ExecutionPhase.Worker]?.completed, true);
  const key = `${ExecutionPhase.FalsifierPrefix}0`;
  assert.equal(node.phases[key]?.completed, false);
  const input = resolve(node.input, "source.txt");
  const original = await readFileBytes(input, IoLimit.DataBytes);
  const callsPath = resolve(
    created.root,
    RunFile.Steps,
    "deliver",
    `${RunFile.AttemptPrefix}1`,
    `${RunFile.ReviewPrefix}0`,
    ".titan/vendor-fixture/calls.jsonl",
  );
  const calls = await readFileBytes(callsPath, IoLimit.DataBytes);
  await stopCommand(first);
  if (changed) await replaceCandidate(before, "deliver");
  const next = spawnServer(home, paths.cli, SdkProcessFixture.DaemonTimeout);
  resources.defer(() => stopCommand(next));
  assert.ok(await waitUntil(() => serverReady(home, next.pid), SdkProcessFixture.ObserveAttempts));
  await client.control(created.run_id, RunAction.Resume);
  assert.ok(
    await waitUntil(async () => {
      const state = (await client.get(created.run_id)).state;
      return state === RunStatus.Passed || state === RunStatus.Blocked;
    }, SdkProcessFixture.ObserveAttempts),
  );
  const after = RunSchema.parse(await client.get(created.run_id));
  const delivered = after.nodes.deliver;
  assert.ok(delivered);
  assert.equal(delivered.attempt, 1);
  assert.equal(delivered.refutations, 0);
  assert.deepEqual(delivered.evidence, []);
  if (changed) {
    assert.equal(after.state, RunStatus.Blocked);
    assert.equal(after.artifacts, null);
    assertCandidatePhases(node, delivered);
    assert.deepEqual(await readFileBytes(callsPath, IoLimit.DataBytes), calls);
    return true;
  }
  assert.equal(after.state, RunStatus.Passed);
  assert.equal(delivered.phases[ExecutionPhase.Worker]?.executions, 1);
  assert.equal(delivered.phases[key]?.executions, 2);
  assert.equal(delivered.phases[key]?.session_id, node.phases[key]?.session_id);
  assert.deepEqual(await readFileBytes(input, IoLimit.DataBytes), original);
  assert.ok(after.artifacts);
  assert.deepEqual(
    await readFileBytes(resolve(after.artifacts, "DELIVERED.txt"), IoLimit.DataBytes),
    Buffer.from("Delivered by SDK stub"),
  );
  return true;
}

async function candidateScriptApproval(
  home: string,
  client: ReturnType<typeof createRunClient>,
  run: Run,
) {
  const requests = createRequestClient(home);
  assert.ok(
    await waitUntil(async () => {
      const current = RunSchema.parse(await client.get(run.run_id));
      if (settledDispatch.includes(current.state)) throw new Error(dispatchError(current));
      return current.state === RunStatus.Waiting;
    }, SdkProcessFixture.ObserveAttempts),
  );
  const pending = (await requests.list({ run_id: run.run_id })).requests
    .map(({ request }) => request)
    .find(({ answer }) => answer === null);
  assert.ok(pending);
  const phase = pending.scope.arguments[2];
  const snapshot = RunSchema.parse(await client.get(run.run_id));
  const worker = phase?.slice("falsifier-".length, phase.lastIndexOf("."));
  assert.ok(worker);
  assert.equal(
    pending.scope.content_hashes.candidate,
    snapshot.nodes.deliver?.phases[worker]?.candidate_hash,
  );
  return async () =>
    requests.answer(
      {
        run_id: run.run_id,
        request_id: pending.request_id,
        version: pending.version,
        decision: RequestDecision.Approve,
        reason: "Approve the exact candidate script",
        client_id: "owner",
      },
      ApprovalLevel.Human,
    );
}

export function candidateLiveScriptProcess(
  edit: string,
  restart: boolean,
  paths: SdkProbePaths = {},
) {
  return withTemporaryDirectory(async (root) => {
    const vendors = await candidateVendor(root, [1], true, false, paths.vendors);
    const { home, project } = await prepareSdkProject(
      root,
      Backend.Codex,
      0,
      false,
      vendors,
      undefined,
      WorkspaceModeSetting.Live,
    );
    const input = resolve(project, "orders.ts");
    const sibling = resolve(project, "inventory.ts");
    await writeFile(input, "original");
    const client = createRunClient(home);
    await using resources = new AsyncDisposableStack();
    const daemon = async () => {
      const child = spawnServer(home, paths.cli, SdkProcessFixture.DaemonTimeout);
      resources.defer(() => stopCommand(child));
      assert.ok(
        await waitUntil(() => serverReady(home, child.pid), SdkProcessFixture.ObserveAttempts),
      );
      return child;
    };
    const first = await daemon();
    const { steps, ...base } = vendorRecoveryWorkflow("complete");
    const workflow = {
      ...base,
      personas: { ...base.personas, judge: base.personas.checker },
      steps: steps.map((step) => ({
        ...step,
        falsify: [
          {
            script: `test "$PWD" = "${project}" || exit 7; value=$(cat orders.ts); sleep 1; test "$value" = part-1.1`,
          },
        ],
        files: ["orders.ts"],
        candidates: 2,
        judge: "judge",
        max_attempts: 1,
      })),
    };
    const run = RunSchema.parse(
      await client.submit({
        project,
        workflow,
        backend: Backend.Codex,
        client_id: "candidate-script",
        submission_id: edit,
      }),
    );
    const approve = await candidateScriptApproval(home, client, run);
    if (restart) {
      await stopCommand(first);
      await daemon();
    }
    await approve();
    await assertLiveScript(client, run, input, sibling, edit);
    if (edit !== "disjoint") return true;
    await (await candidateScriptApproval(home, client, run))();
    const final = await scopedCandidatePassed(client, run);
    const phase = final.nodes.deliver?.phases["falsifier-part-1.1.0"];
    assert.ok(phase?.completed);
    assert.equal(phase.candidate_hash, final.nodes.deliver?.phases["part-1.1"]?.candidate_hash);
    assert.equal(await readFile(input, "utf8"), "part-1.1");
    assert.equal(await readFile(sibling, "utf8"), "external");
    return true;
  });
}

async function assertLiveScript(
  client: ReturnType<typeof createRunClient>,
  run: Run,
  input: string,
  sibling: string,
  edit: string,
) {
  assert.ok(
    await waitUntil(async () => {
      const status = RunSchema.parse(await client.get(run.run_id));
      if (settledDispatch.includes(status.state))
        throw new Error(
          `${dispatchError(status)} ${JSON.stringify((await scopeJournal(run)).slice(-3).map(({ type, data }) => ({ type, data })))}`,
        );
      return (await scopeJournal(run)).some(({ type }) => type === RunEventKind.ScriptStarted);
    }, SdkProcessFixture.ObserveAttempts),
  );
  if (edit === "disjoint") {
    await writeFile(sibling, "external");
    return;
  }
  await writeFile(edit === "replace" ? sibling : input, "external");
  if (edit === "replace") await rename(sibling, input);
  assert.ok(
    await waitUntil(async () => {
      return (await client.get(run.run_id)).state === RunStatus.Blocked;
    }, SdkProcessFixture.ObserveAttempts),
  );
  const final = RunSchema.parse(await client.get(run.run_id));
  assert.equal(final.nodes.deliver?.phases["falsifier-part-0.1.0"]?.completed, false);
  assert.equal(
    (await scopeJournal(run)).filter(({ type }) => type === RunEventKind.ScriptCompleted).length,
    0,
  );
  assert.equal(await readFile(input, "utf8"), "external");
}
