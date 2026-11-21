import { strict as assert } from "node:assert";
import { chmod, mkdir, readFile, rename, rm, rmdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { FakeBackend } from "@titan/backend-fake";
import { initialPhase } from "@titan/board";
import { resolveConfig } from "@titan/config";
import {
  AgentTool,
  ApprovalLevel,
  Backend,
  BoardFile,
  BoardLimit,
  ErrorCode,
  ExecutionPhase,
  NativeToolRole,
  Newline,
  PathPart,
  RequestDecision,
  RunEventKind,
  RunFile,
  RunStatus,
  ScriptSandbox,
  StepStatus,
  Verdict,
  WorkspaceMode,
  WorkspaceModeSetting,
} from "@titan/constants";
import { OperationalError } from "@titan/errors";
import {
  executionFailure,
  liveCandidateConflict,
  RunnerMessage,
  ScriptSandboxMessage,
} from "@titan/messages";
import { ownedCommandProcesses } from "@titan/process";
import { Engine } from "@titan/runner";
import { scopedScripts } from "@titan/server";
import { readFileBytes } from "@titan/streams";
import { vendorRecoveryWorkflow } from "@titan/test-factories";
import { withTemporaryDirectory } from "@titan/test-framework/files";
import { type NodeState, PhaseSchema, type Run, RunEventSchema } from "@titan/types";
import { validateWorkflow } from "@titan/workflow";
import { readTree, treeHash } from "@titan/workspace";
import { isolatedWorkspace } from "../support/isolated.ts";
import { knowledgeAttemptScope } from "./knowledge-attempts.ts";

export async function replaceCandidate(run: Run, step: string, sidecar = true): Promise<void> {
  const candidate = resolve(
    run.root,
    RunFile.Steps,
    step,
    `${RunFile.AttemptPrefix}1`,
    RunFile.Candidate,
  );
  await writeFile(resolve(candidate, "source.txt"), Buffer.from("Replacement candidate"));
  if (!sidecar) return;
  await writeFile(
    resolve(candidate, PathPart.Parent, RunFile.CandidateHash),
    Buffer.from(await treeHash(await readTree(candidate, run.config.value.limits))),
  );
}

export function candidateCommitmentRecovery(parent: boolean, changed: boolean, legacy = false) {
  return withTemporaryDirectory((project) =>
    observeCandidateCommitment(project, parent, changed, legacy),
  );
}

async function observeCandidateCommitment(
  project: string,
  parent: boolean,
  changed: boolean,
  legacy: boolean,
) {
  await writeFile(resolve(project, "source.txt"), Buffer.from("Original input"));
  let interrupted = false;
  let calls = 0;
  const backend = new FakeBackend(async (spec) => {
    calls++;
    const key = parent ? ExecutionPhase.Worker : `${ExecutionPhase.FalsifierPrefix}0`;
    if (spec.invocation_id === `deliver/1/${key}` && !interrupted) {
      interrupted = true;
      throw new OperationalError(ErrorCode.CodexExecution, "Controlled interruption");
    }
    const worker = { ok: true, marker: "candidate", turn: 1 };
    const review = { verdict: Verdict.Survived, evidence: "Independent review" };
    return { json: spec.writable ? worker : review };
  });
  const factory = () => backend;
  let engine = new Engine(factory);
  const workflow = vendorRecoveryWorkflow("Review candidate commitment");
  const step = workflow.steps[0];
  assert.ok(step);
  const overrides = { recovery: { max_retries: 1 } };
  const steps = parent ? [{ ...step, id: "parent" }, step] : [step];
  const config = await resolveConfig({
    home: resolve(project, "home"),
    project,
    overrides: { ...isolatedWorkspace, ...overrides },
  });
  const run = await engine.create({
    project,
    config,
    plan: validateWorkflow({ ...workflow, steps }),
    backend: Backend.Fake,
    client_id: "candidate-commitment",
    submission_id: "restart",
  });
  await engine.start(run.run_id);
  const before = await engine.snapshot(run.run_id);
  assert.equal(before.state, RunStatus.Blocked);
  const node = before.nodes.deliver;
  assert.ok(node);
  if (parent) assert.equal(before.nodes.parent?.state, StepStatus.Passed);
  else assert.equal(node.phases[ExecutionPhase.Worker]?.completed, true);
  const initialCalls = calls;
  if (legacy) await removeCandidateCommitments(before);
  if (changed) await replaceCandidate(before, parent ? "parent" : "deliver", !legacy);
  engine = new Engine(factory);
  await engine.load(run.root);
  await engine.resume(run.run_id);
  const after = await engine.snapshot(run.run_id);
  const delivered = after.nodes.deliver;
  assert.ok(delivered);
  assert.equal(delivered.attempt, 1);
  assert.equal(delivered.refutations, 0);
  assert.deepEqual(delivered.evidence, []);
  if (changed) {
    assert.equal(after.state, RunStatus.Blocked);
    assert.equal(after.artifacts, null);
    assert.equal(calls, initialCalls);
    if (parent) assert.deepEqual(delivered.phases, node.phases);
    else assertCandidatePhases(node, delivered);
    return true;
  }
  assert.equal(after.state, RunStatus.Passed);
  assert.equal(calls, initialCalls + (parent ? 2 : 1));
  return true;
}

async function removeCandidateCommitments(run: Run): Promise<void> {
  removeCandidateHashes(run);
  const path = resolve(run.root, BoardFile.Journal);
  const records = (await readFileBytes(path, BoardLimit.RecordBytes))
    .toString()
    .trim()
    .split(Newline);
  const lines: string[] = [];
  for (const line of records) {
    const event = RunEventSchema.parse(JSON.parse(line));
    removeCandidateHashes(event.state);
    lines.push(JSON.stringify(event));
  }
  await writeFile(path, Buffer.from(lines.join(Newline) + Newline));
}

function removeCandidateHashes(run: Run): void {
  const phases = Object.values(run.nodes).flatMap((node) => Object.values(node.phases));
  for (const phase of phases) Reflect.deleteProperty(phase, "candidate_hash");
}

export function candidateCommitmentPhase(value: unknown): boolean {
  return PhaseSchema.safeParse(
    value === undefined ? initialPhase() : { ...initialPhase(), candidate_hash: value },
  ).success;
}

export function assertCandidatePhases(before: NodeState, after: NodeState): void {
  assert.deepEqual(after.phases[ExecutionPhase.Worker], before.phases[ExecutionPhase.Worker]);
  const key = `${ExecutionPhase.FalsifierPrefix}0`;
  assert.deepEqual(after.phases[key], { ...before.phases[key], error: after.phases[key]?.error });
  assert.equal(after.phases[key]?.error, before.phases[key]?.error);
}

export function candidateCommitmentPublication(executable: boolean, changed: boolean) {
  return withTemporaryDirectory(async (project) => {
    await writeFile(resolve(project, "source.txt"), Buffer.from("Original input"));
    let calls = 0;
    const backend = new FakeBackend(async (spec) => {
      calls++;
      if (spec.writable) {
        await writeFile(resolve(spec.cwd, "source.txt"), Buffer.from("Worker candidate"));
        await chmod(
          resolve(spec.cwd, "source.txt"),
          executable ? WorkspaceMode.PrivateExecutable : WorkspaceMode.PrivateFile,
        );
      } else if (changed) await replaceCandidate(run, "deliver");
      const worker = { ok: true, marker: "candidate", turn: 1 };
      const reviewed = { verdict: Verdict.Survived, evidence: "Independent review" };
      return { json: spec.writable ? worker : reviewed };
    });
    const engine = new Engine(() => backend);
    const config = await resolveConfig({
      home: resolve(project, "home"),
      project,
      overrides: isolatedWorkspace,
    });
    const run = await engine.create({
      project,
      config,
      plan: validateWorkflow(vendorRecoveryWorkflow("Review publication commitment")),
      backend: Backend.Fake,
      client_id: "candidate-publication",
      submission_id: "one",
    });
    await engine.start(run.run_id);
    const final = await engine.snapshot(run.run_id);
    const node = final.nodes.deliver;
    assert.ok(node);
    assert.equal(final.state, changed ? RunStatus.Blocked : RunStatus.Passed);
    assert.equal(node.state, changed ? StepStatus.Blocked : StepStatus.Passed);
    assert.equal(node.attempt, 1);
    assert.equal(node.refutations, 0);
    assert.deepEqual(node.evidence, []);
    assert.equal(calls, 2);
    assert.equal(node.phases[ExecutionPhase.Worker]?.completed, true);
    assert.equal(node.phases[`${ExecutionPhase.FalsifierPrefix}0`]?.completed, true);
    assert.ok(node.phases[ExecutionPhase.Worker]?.candidate_hash);
    if (changed) assert.equal(final.artifacts, null);
    else assert.ok(final.artifacts);
    return true;
  });
}

export function candidateEngineSelection(
  survivors: number[],
  winner: number | null,
  interrupt: boolean,
  executions: number,
  malformed = false,
  captured = false,
) {
  return withTemporaryDirectory(async (project) => {
    await writeFile(resolve(project, "source.txt"), "original");
    const fixture = vendorRecoveryWorkflow();
    const step = fixture.steps[0];
    assert.ok(step);
    const plan = validateWorkflow({
      ...fixture,
      personas: {
        ...fixture.personas,
        judge: fixture.personas.checker,
        reader: { ...fixture.personas.worker, tools: [AgentTool.Read] },
      },
      steps: [
        { ...step, files: ["source.txt"], candidates: 2, judge: "judge" },
        { ...step, id: "consumer", do: { persona: "reader", task: "Read selected file" } },
      ],
    });
    const config = await resolveConfig({
      home: resolve(project, "home"),
      project,
      overrides: {
        workspace: { mode: WorkspaceModeSetting.Live },
        recovery: { max_retries: interrupt ? 1 : 0 },
        defaults: { max_attempts: 2 },
      },
    });
    const dispatches: string[] = [];
    const backend = new FakeBackend(async (spec, prompt) => {
      const key = spec.invocation_id.split("/").at(-1) ?? "";
      dispatches.push(key);
      if (spec.invocation_id.startsWith("consumer/"))
        return candidateConsumer(engine, run, key, winner);
      if (key.startsWith("part-")) {
        assert.equal(await readFile(resolve(spec.cwd, "source.txt"), "utf8"), "original");
        await writeFile(resolve(spec.cwd, "source.txt"), key);
        return { json: { ok: true, marker: key, turn: 1 } };
      }
      if (key === "falsifier-.0.1") {
        const [first, second] = JSON.parse(prompt).candidate;
        assert.equal(first.result.marker, "part-0.1");
        assert.equal(second.result.marker, "part-1.1");
        return {
          json: { winner: malformed ? "C" : winner === 0 ? "A" : "B", reason: "Preferred output" },
        };
      }
      const marker = JSON.parse(prompt).candidate.result.marker;
      assert.equal(key, `falsifier-${marker}.0`);
      assert.equal(await readFile(resolve(spec.cwd, "source.txt"), "utf8"), marker);
      await assertCandidateRead(engine, run, key, marker);
      if (interrupt && !interrupted && marker === "part-1.1") {
        interrupted = true;
        throw new OperationalError(ErrorCode.CodexExecution, "Controlled interruption");
      }
      const survived = survivors.some((index) => marker.startsWith(`part-${index}.`));
      return { json: { verdict: survived ? Verdict.Survived : Verdict.Refuted, evidence: marker } };
    });
    let interrupted = false;
    let engine: Engine = new Engine(() => backend);
    const run = await engine.create({
      project,
      config,
      plan,
      backend: Backend.Fake,
      client_id: "candidate-contract",
      submission_id: "one",
    });
    await engine.start(run.run_id);
    const before = await engine.snapshot(run.run_id);
    if (interrupt)
      assert.equal(before.state, RunStatus.Blocked, before.error ?? "Expected interrupted review");
    const checkpoint = captured ? await rewindCandidateCapture(run) : undefined;
    const dispatchCount = dispatches.length;
    if (interrupt) {
      engine = new Engine(() => backend);
      const loaded = await engine.load(run.root);
      if (checkpoint) assert.deepEqual(loaded.nodes.deliver?.phases["part-1.1"], checkpoint);
      await engine.resume(run.run_id);
    }
    const final = await engine.snapshot(run.run_id);
    assert.equal(
      final.state,
      malformed ? RunStatus.Blocked : winner === null ? RunStatus.Failed : RunStatus.Passed,
      final.error ?? "Unexpected run state",
    );
    assert.equal((await engine.usage(run.run_id)).executions, executions);
    const node = final.nodes.deliver;
    assert.ok(node);
    if (malformed) {
      assert.equal(final.artifacts, null);
      assert.equal(
        node.phases["falsifier-.0.1"]?.error,
        executionFailure(ErrorCode.CheckerProtocol, RunnerMessage.InvalidJudgement),
      );
      assert.equal(node.phases["falsifier-.0.1"]?.completed, false);
      return true;
    }
    assert.equal(node.candidate_selection?.kept, winner);
    assert.equal(node.candidate_selection?.judgements.length, survivors.length === 2 ? 1 : 0);
    assert.equal(node.refutations, 2 - survivors.length);
    if (checkpoint) {
      const worker = node.phases["part-1.1"];
      assert.equal(worker?.completed, true);
      assert.equal(worker.capture_pending, undefined);
      assert.equal(worker.execution_id, checkpoint.execution_id);
      assert.equal(worker.candidate_hash, checkpoint.candidate_hash);
      assert.equal(worker.executions, 1);
      assert.deepEqual(node.reconciliations ?? [], []);
      assert.equal(node.attempt, 1);
      assert.equal(dispatchCount, 6);
      assert.deepEqual(dispatches.slice(dispatchCount), [
        "falsifier-part-1.1.0",
        "worker",
        "falsifier-0",
      ]);
    } else if (interrupt) {
      assert.deepEqual(node.phases["part-1.1"], before.nodes.deliver?.phases["part-1.1"]);
      assert.equal(node.phases["falsifier-part-1.1.0"]?.executions, 2);
    }
    if (winner !== null) {
      const marker = `part-${winner}.1`;
      assert.deepEqual(node.output, { ok: true, marker, turn: 1 });
      assert.deepEqual(final.nodes.consumer?.output, node.output);
      assert.ok(final.artifacts);
      assert.equal(await readFile(resolve(final.artifacts, "source.txt"), "utf8"), marker);
    } else {
      assert.equal(final.artifacts, null);
      assert.equal(await readFile(resolve(project, "source.txt"), "utf8"), "original");
    }
    return true;
  });
}

async function rewindCandidateCapture(run: Run) {
  const key = "part-1.1";
  const journal = resolve(run.root, BoardFile.Journal);
  const lines = (await readFileBytes(journal, BoardLimit.RecordBytes))
    .toString("utf8")
    .trimEnd()
    .split(Newline);
  const boundary = lines.findIndex((line) => {
    const event = RunEventSchema.parse(JSON.parse(line));
    const phase = event.state.nodes.deliver?.phases[key];
    return (
      event.type === RunEventKind.PhaseCaptured && phase?.capture_pending && phase.candidate_hash
    );
  });
  assert.ok(boundary >= 0);
  const event = RunEventSchema.parse(JSON.parse(lines[boundary] ?? ""));
  const phase = event.state.nodes.deliver?.phases[key];
  assert.ok(phase?.capture_pending && phase.candidate_hash);
  assert.equal(phase.completed, false);
  const candidate = resolve(
    run.root,
    RunFile.Steps,
    "deliver",
    `${RunFile.AttemptPrefix}1`,
    key,
    RunFile.Candidate,
  );
  const retained = await readFile(resolve(candidate, "source.txt"));
  assert.deepEqual(retained, Buffer.from(key));
  await writeFile(resolve(run.project, "source.txt"), retained);
  await writeFile(journal, lines.slice(0, boundary + 1).join(Newline) + Newline);
  return phase;
}

async function assertCandidateRead(engine: Engine, run: Run, key: string, marker: string) {
  const node = engine.get(run.run_id).nodes.deliver;
  const execution = node?.phases[key]?.execution_id;
  assert.ok(execution);
  const scope = {
    ...knowledgeAttemptScope(),
    run_id: run.run_id,
    step_id: "deliver",
    candidate_id: ExecutionPhase.Worker,
    execution_id: execution,
    role: NativeToolRole.Checker,
  };
  const result = await engine.readNativeFile(scope, "source.txt");
  assert.equal(result.content, Buffer.from(marker).toString("base64"));
  const phase = node.phases[key];
  assert.ok(phase);
  Reflect.deleteProperty(node.phases, key);
  try {
    for (const invalid of [
      `${key}.0`,
      "falsifier-0",
      "falsifier-.1.0",
      "falsifier-part-2.1.0",
      "falsifier-part-0.1.1",
    ]) {
      node.phases[invalid] = phase;
      await assert.rejects(engine.readNativeFile(scope, "source.txt"), {
        code: ErrorCode.PermissionDenied,
      });
      Reflect.deleteProperty(node.phases, invalid);
    }
  } finally {
    node.phases[key] = phase;
  }
}

async function candidateConsumer(engine: Engine, run: Run, key: string, winner: number | null) {
  if (key !== ExecutionPhase.Worker)
    return { json: { verdict: Verdict.Survived, evidence: "Checked selected file" } };
  assert.notEqual(winner, null);
  const marker = `part-${winner}.1`;
  const execution = engine.get(run.run_id).nodes.consumer?.phases[key]?.execution_id;
  assert.ok(execution);
  await writeFile(resolve(run.project, "source.txt"), "outside");
  const result = await engine.readNativeFile(
    {
      ...knowledgeAttemptScope(),
      run_id: run.run_id,
      step_id: "consumer",
      candidate_id: ExecutionPhase.Worker,
      execution_id: execution,
      role: NativeToolRole.Worker,
    },
    "source.txt",
  );
  assert.equal(result.content, Buffer.from(marker).toString("base64"));
  return { json: { ok: true, marker, turn: 1 } };
}

async function directoryScanConflict(): Promise<boolean> {
  return withTemporaryDirectory(async (root) => {
    const nested = resolve(root, "inputs", "empty");
    const input = resolve(root, "inputs", "source.txt");
    await mkdir(nested, { recursive: true });
    await writeFile(input, "original");
    let scans = 0;
    let observed = false;
    const capture = readTree(root, undefined, undefined, [], ["inputs"], async (path) => {
      if (path === "inputs/empty") observed = true;
      if (path !== PathPart.Current || ++scans !== 2) return;
      assert.equal(observed, true);
      await rmdir(nested);
    });
    await assert.rejects(capture, { code: ErrorCode.SnapshotChanged });
    assert.equal(scans, 2);
    await assert.rejects(readFile(nested), { code: "ENOENT" });
    assert.equal(await readFile(input, "utf8"), "original");
    return true;
  });
}

export function candidateScriptEngine(restart: boolean, change: string) {
  if (change === "directory-scan") return directoryScanConflict();
  return withTemporaryDirectory(async (root) => {
    const project = resolve(root, "project");
    const home = resolve(root, "home");
    const transient = change === "directory-transient";
    const replaced = change === "directory-replaced";
    const removed = change === "directory-removed";
    const platform = change === "mac" ? ScriptSandbox.Mac : ScriptSandbox.Linux;
    const overlaps = transient || replaced;
    const directory = change === "directory" || overlaps || removed;
    const name = directory ? "inputs/source.txt" : "source.txt";
    const input = resolve(project, name);
    const nested = resolve(project, "inputs", "empty");
    await mkdir(directory ? nested : project, { recursive: true });
    const commandText = removed
      ? "test -d inputs/empty"
      : directory
        ? `cat ${name}`
        : "printf checked";
    await writeFile(input, "original");
    const fixture = vendorRecoveryWorkflow();
    const step = fixture.steps[0];
    assert.ok(step);
    let workers = 0;
    let scripts = 0;
    let reviewers = 0;
    const backend = new FakeBackend(async (spec, prompt) => {
      const key = spec.invocation_id.split("/").at(-1);
      assert.ok(key);
      if (key.startsWith("part-")) {
        workers++;
        assert.equal(await readFile(input, "utf8"), "original");
        await writeFile(input, key);
        return { json: { ok: true, marker: key, turn: 1 } };
      }
      reviewers++;
      const marker = JSON.parse(prompt).candidate.result.marker;
      assert.equal(await readFile(input, "utf8"), marker);
      return {
        json: {
          verdict: marker === "part-1.1" ? Verdict.Survived : Verdict.Refuted,
          evidence: marker,
        },
      };
    });
    const create = (): Engine =>
      new Engine(
        () => backend,
        {},
        {
          scripts: scopedScripts(
            () => engine,
            1,
            1,
            {
              spawn(command, cwd) {
                assert.equal(cwd, project);
                assert.equal(command.at(-1), commandText);
                scripts++;
                if (directory && !overlaps) return ownedCommandProcesses.spawn(command, cwd);
                const exited = async () => {
                  if (directory)
                    assert.equal(
                      await readFile(resolve(cwd, name), "utf8"),
                      `part-${scripts - 1}.1`,
                    );
                  if (transient) {
                    const extra = resolve(nested, "transient.txt");
                    await writeFile(extra, "created during the check");
                    await rm(extra);
                  }
                  if (replaced) {
                    const original = resolve(nested, "original.txt");
                    await rename(input, original);
                    await writeFile(input, "replacement");
                    await rename(original, input);
                  }
                  return 0;
                };
                return {
                  pid: 1,
                  stdout: new Blob(["checked"]).stream(),
                  stderr: new Blob([]).stream(),
                  exited: exited(),
                  signalCode: null,
                  kill() {},
                };
              },
              stop(pid) {
                if (directory && !overlaps) ownedCommandProcesses.stop(pid);
              },
            },
            platform,
          ),
        },
      );
    let engine = create();
    const run = await engine.create({
      project,
      config: await resolveConfig({ home, project }),
      plan: validateWorkflow({
        ...fixture,
        personas: { ...fixture.personas, judge: fixture.personas.checker },
        steps: [
          {
            ...step,
            files: [directory ? "inputs" : name],
            candidates: 2,
            judge: "judge",
            max_attempts: 1,
            falsify: [{ script: commandText }, ...step.falsify],
          },
        ],
      }),
      backend: Backend.Fake,
      client_id: "candidate-script",
      submission_id: "candidate-script",
    });
    await engine.start(run.run_id);
    if (platform === ScriptSandbox.Mac) {
      const current = engine.get(run.run_id);
      assert.equal(current.state, RunStatus.Blocked, current.error ?? "");
      const events = (await engine.events(run.run_id)).events;
      assert.deepEqual(events.findLast(({ type }) => type === RunEventKind.StepBlocked)?.data, {
        step_id: "deliver",
        error: ScriptSandboxMessage.ReadClaimPlatform,
      });
      assert.equal((await engine.requests.list(run.run_id)).length, 0);
      assert.equal(workers, 1);
      assert.equal(scripts, 0);
      assert.equal(reviewers, 0);
      return true;
    }
    assert.equal(engine.get(run.run_id).state, RunStatus.Waiting, run.error ?? "");
    assert.equal(scripts, 0);
    assert.equal(reviewers, 0);
    if (removed) await rmdir(nested);
    if (change === "retain-generated") {
      const journal = resolve(run.root, BoardFile.Journal);
      const lines = (await readFileBytes(journal, BoardLimit.RecordBytes))
        .toString("utf8")
        .trimEnd()
        .split(Newline);
      const legacyLines = lines.map((line) => {
        const event = RunEventSchema.parse(JSON.parse(line));
        delete event.state.omit_generated_workspace;
        return JSON.stringify(event);
      });
      await writeFile(journal, legacyLines.join(Newline) + Newline);
    }
    if (restart) {
      engine = create();
      await engine.load(run.root);
    }
    if (change === "retain-generated")
      assert.equal(Object.hasOwn(engine.get(run.run_id), "omit_generated_workspace"), false);
    if (change === "file") await writeFile(input, "external");
    const first = await approveCandidateScript(engine, run, 0);
    const blocked = overlaps || removed || change === "file";
    if (blocked) {
      const current = engine.get(run.run_id);
      assert.equal(current.state, RunStatus.Blocked, current.error ?? "");
      const blockedEvent = (await engine.events(run.run_id)).events.findLast(
        ({ type }) => type === RunEventKind.StepBlocked,
      );
      assert.ok(blockedEvent);
      const conflictPath = removed ? "inputs/empty" : transient ? nested : name;
      const expectedErrors = replaced
        ? [input, resolve(project, "inputs"), nested].map(liveCandidateConflict)
        : [liveCandidateConflict(conflictPath)];
      assert.ok(
        expectedErrors.some((error) =>
          isDeepStrictEqual(blockedEvent.data, { step_id: "deliver", error }),
        ),
        JSON.stringify(blockedEvent.data),
      );
      assert.equal(await readFile(input, "utf8"), change === "file" ? "external" : "part-0.1");
      if (removed) await assert.rejects(readFile(nested), { code: "ENOENT" });
      assert.equal(workers, 1);
      assert.equal(scripts, overlaps ? 1 : 0);
      const events = (await engine.events(run.run_id)).events;
      if (removed)
        assert.equal(events.filter(({ type }) => type === RunEventKind.ScriptStarted).length, 0);
      assert.equal(events.filter(({ type }) => type === RunEventKind.ScriptCompleted).length, 0);
      assert.equal(reviewers, 0);
      assert.equal(current.artifacts, null);
      return true;
    }
    const waiting = engine.get(run.run_id);
    assert.equal(waiting.state, RunStatus.Waiting, waiting.error ?? "");
    assert.equal(reviewers, 1);
    const second = await approveCandidateScript(engine, run, 1);
    assert.notEqual(first, second);
    const final = engine.get(run.run_id);
    assert.equal(final.state, RunStatus.Passed, final.error ?? "");
    assert.equal(final.nodes.deliver?.candidate_selection?.kept, 1);
    assert.equal(workers, 2);
    assert.equal(scripts, 2);
    assert.equal(reviewers, 2);
    const events = (await engine.events(run.run_id)).events;
    assert.equal(events.filter(({ type }) => type === RunEventKind.ScriptCompleted).length, 2);
    return true;
  });
}

async function approveCandidateScript(engine: Engine, run: Run, index: number) {
  const worker = `part-${index}.1`;
  const request = (await engine.requests.list(run.run_id)).find(({ answer }) => answer === null);
  assert.ok(request);
  assert.equal(request.scope.arguments[2], `falsifier-${worker}.0`);
  const candidate = engine.get(run.run_id).nodes.deliver?.phases[worker]?.candidate_hash;
  assert.ok(candidate);
  assert.equal(request.scope.content_hashes.candidate, candidate);
  assert.ok(request.scope.content_hashes.claimant);
  await engine.requests.answer(
    {
      run_id: run.run_id,
      request_id: request.request_id,
      version: request.version,
      decision: RequestDecision.Approve,
      reason: "Reviewed candidate script",
    },
    { client_id: "owner", authority: ApprovalLevel.Human },
  );
  await engine.resume(run.run_id);
  return request.request_id;
}
