import { relative, resolve } from "node:path";
import { atomicWrite, initialPhase } from "@titan/board";
import {
  BoardLimit,
  ErrorCode,
  ExecutionPhase,
  type FailureKind,
  FileAccessMode,
  FileEncoding,
  ProofAnswer,
  ProofReportFormat,
  RunEventKind,
  RunFile,
  RunFormat,
  RunHubOutcome,
  ScriptExecution,
  SplitInput,
  StepStatus,
  TitanRelease,
  Verdict,
  VerifyKind,
  WorkflowField,
} from "@titan/constants";
import { hash, newId } from "@titan/core";
import { OperationalError, TitanError } from "@titan/errors";
import { liveCandidateConflict, RunnerMessage, stepReference } from "@titan/messages";
import type { RequestLedger } from "@titan/requests";
import { jsonBytes } from "@titan/streams";
import {
  type CandidateOutcome,
  type CommandCapture,
  type FalsifierAnswer,
  FalsifierAnswerSchema,
  type FalsifyResult,
  type FileMap,
  type NodeState,
  type PhaseContext,
  RecordedScriptAnswerSchema,
  type Run,
  type RunCommit,
  type SavedCommandCapture,
  SavedCommandCaptureSchema,
  type ScriptCheck,
  ScriptProofRecordSchema,
  type Split,
  type Step,
} from "@titan/types";
import { assertBuiltFeatures, personaAction } from "@titan/workflow";
import {
  createWorkspace,
  exists,
  fileIdentity,
  readTree,
  treeHash,
  writeTree,
} from "@titan/workspace";
import {
  assembleRun,
  candidateChecksum,
  currentCandidate,
  runParents,
  verifyAttemptInput,
  verifyCandidate,
} from "./artifacts.ts";
import { candidateReviewKey, candidateWorkerKey, judgeKey, runCandidates } from "./candidates.ts";
import type { Capacity } from "./capacity.ts";
import { accessMode, type FileAccess } from "./file-access.ts";
import { reconcileFiles } from "./file-reconciliation.ts";
import { readRunSnapshot, stepFolder } from "./file-scope.ts";
import type { RunKnowledge } from "./knowledge.ts";
import {
  liveRun,
  readLiveWriteTree,
  rollBack,
  scoped,
  verifyLiveCandidate,
  workPath,
} from "./live.ts";
import { recordPersonaQuality } from "./persona-quality.ts";
import type { AgentPhases } from "./phases.ts";
import { assertProofCheckers } from "./proof-checkers.ts";
import { assertCaptured, receiveWorker, restoreCaptured, sealWorker } from "./received.ts";
import { reconcileReceived, verifyReconciliation, workerAction } from "./reconciliation.ts";
import type { RunHubFlow } from "./run-hub-flow.ts";
import { loadScriptCapture, saveScriptCapture } from "./script-captures.ts";
import { scriptVerdict } from "./script-verdict.ts";
import { referenceValue, runParts, splitWidth } from "./split.ts";
import { withWriteInputs } from "./write-inputs.ts";
import { recordWrittenFiles } from "./written-files.ts";

export class RunSteps {
  constructor(
    private phases: AgentPhases,
    private knowledge: RunKnowledge,
    private hub: RunHubFlow,
    private commit: RunCommit,
    private capacity: Capacity,
    private requests: () => RequestLedger,
    private scripts?: ScriptCheck,
    private files?: FileAccess,
  ) {}
  private verifyInput(run: Run, step: Step, input: string, signal: AbortSignal): Promise<FileMap> {
    return this.capacity.use(
      run.run_id,
      signal,
      async () => withWriteInputs(run, step, await verifyAttemptInput(run, step, input)),
      {
        max_parallel: run.config.value.limits.max_parallel,
      },
    );
  }

  private async prepareReview(
    run: Run,
    step: Step,
    candidate: string,
    reviewFolder: string,
  ): Promise<void> {
    await verifyCandidate(run, step, candidate);
    if (liveRun(run)) return;
    if (!(await exists(reviewFolder)))
      await createWorkspace(
        run.project,
        reviewFolder,
        await readTree(candidate, run.config.value.limits),
        run.config.value.limits,
      );
  }

  private async prepare(run: Run, step: Step, state: NodeState, folder: string): Promise<void> {
    if (!state.input) {
      const limits = run.config.value.limits;
      const live = liveRun(run);
      const files = live
        ? scoped(run, step, await readLiveWriteTree(run, step))
        : await assembleRun(run, runParents(run, step));
      const input = resolve(folder, RunFile.Input);
      const work = workPath(run, state, folder);
      await writeTree(input, files, limits);
      if (!live) await createWorkspace(run.project, work, files, limits);
      state.input = input;
      state.work = work;
      await this.commit(run, RunEventKind.AttemptStarted, {
        step_id: step.id,
        attempt: state.attempt,
      });
    }
  }

  private async keepCandidate(
    run: Run,
    step: Step,
    state: NodeState,
    candidate: string,
    output: unknown,
    signal: AbortSignal,
  ): Promise<void> {
    const input = state.reconciliations?.at(-1)?.input ?? state.input;
    if (!input) throw new TitanError(ErrorCode.MissingWorkspace, step.id);
    await verifyReconciliation(run, step, state);
    const before = scoped(run, step, await this.verifyInput(run, step, input, signal));
    const everything = await readTree(candidate, run.config.value.limits);
    await verifyCandidate(run, step, candidate, everything);
    await verifyLiveCandidate(run, candidate, step);
    const after = scoped(run, step, everything);
    state.changes =
      !liveRun(run) || accessMode(run, step) === FileAccessMode.Write
        ? candidateChanges(before, after)
        : {};
    if (!(await this.knowledge.keep(run, step, state))) return;
    signal.throwIfAborted();
    if (liveRun(run)) await recordWrittenFiles(run.project, Object.keys(state.changes));
    state.snapshot = candidate;
    state.output = output;
    await this.hub.keep(run, step, state, this.owner(step), RunHubOutcome.Passed, []);
    signal.throwIfAborted();
    state.state = StepStatus.Passed;
    await this.commit(run, RunEventKind.StepPassed, {
      step_id: step.id,
      attempt: state.attempt,
    });
  }

  private owner(step: Step): string {
    return personaAction(step.do)?.persona ?? step.id;
  }

  private async script(
    context: PhaseContext,
    phase: string,
    script: string,
    cwd: string,
  ): Promise<CommandCapture> {
    if (!this.scripts)
      throw new OperationalError(ErrorCode.ScriptApprovalRequired, RunnerMessage.ScriptApproval);
    try {
      const cached = context.state.phases[phase];
      if (phase !== ExecutionPhase.Worker && cached?.completed) {
        return loadScriptCapture(context.run, cached.answer);
      }
      if (cached) assertCaptured(cached);
      const folder = stepFolder(context.run, context.step, context.state);
      const before =
        phase === ExecutionPhase.Worker
          ? undefined
          : await currentCandidate(context.run, context.step, folder);
      if (before) await verifyLiveCandidate(context.run, before, context.step);
      context.state.phases[phase] ??= initialPhase();
      const execution = {
        run_id: context.run.run_id,
        step_id: context.step.id,
        attempt: context.state.attempt,
        phase,
        execution_id: newId(),
      };
      const file_claim = await this.files?.bind(context.run, context.step, {
        step_id: execution.step_id,
        attempt: execution.attempt,
        phase: execution.phase,
        execution_id: execution.execution_id,
      });
      const started = Date.now();
      const result = await this.scripts(script, cwd, context.signal, {
        ...execution,
        ...(file_claim ? { file_claim } : {}),
      });
      if (phase === ExecutionPhase.Worker) return result;
      const checkpoint = initialPhase();
      checkpoint.execution_id = execution.execution_id;
      if (file_claim) checkpoint.file_claim = file_claim;
      checkpoint.capture_pending = true;
      checkpoint.answer =
        context.run.schema_version >= RunFormat.ProofCaptures
          ? await saveScriptCapture(
              context.run,
              stepFolder(context.run, context.step, context.state),
              execution.execution_id,
              result,
              Math.max(0, Date.now() - started),
            )
          : {
              exit_code: result.exit_code,
              stdout: result.stdout.toString(FileEncoding.Utf8),
              stderr: result.stderr.toString(FileEncoding.Utf8),
              stdout_base64: result.stdout.toString(FileEncoding.Base64),
              stderr_base64: result.stderr.toString(FileEncoding.Base64),
              elapsed_ms: Math.max(0, Date.now() - started),
            };
      context.state.phases[phase] = checkpoint;
      if (context.run.schema_version < RunFormat.ScriptCandidates)
        context.run.schema_version = RunFormat.ScriptCandidates;
      await this.commit(context.run, RunEventKind.PhaseReceived, {
        step_id: context.step.id,
        attempt: context.state.attempt,
        phase,
        execution_id: execution.execution_id,
      });
      if (
        before &&
        liveRun(context.run) &&
        (phase.startsWith(ScriptExecution.CheckPrefix) ||
          phase.startsWith(ScriptExecution.ProofPrefix))
      ) {
        checkpoint.answer = await this.retainScriptCandidate(
          context,
          folder,
          execution.execution_id,
          before,
          SavedCommandCaptureSchema.parse(checkpoint.answer),
        );
      }
      delete checkpoint.capture_pending;
      checkpoint.completed = true;
      await this.commit(context.run, RunEventKind.PhaseCompleted, {
        step_id: context.step.id,
        phase,
      });
      return result;
    } catch (error) {
      if (error instanceof TitanError && error.code === ErrorCode.RequestWaiting)
        context.state.state = StepStatus.Waiting;
      throw error;
    }
  }

  private async retainScriptCandidate(
    context: PhaseContext,
    folder: string,
    execution: string,
    before: string,
    answer: SavedCommandCapture,
  ): Promise<SavedCommandCapture> {
    const { run, step, state } = context;
    const limits = run.config.value.limits;
    const original = await readTree(before, limits);
    const current = await readRunSnapshot(run, run.project);
    const allowed = { ...scoped(run, step, original), ...scoped(run, step, current) };
    for (const path of new Set([...Object.keys(original), ...Object.keys(current)]))
      if (
        fileIdentity(original[path]) !== fileIdentity(current[path]) &&
        !Object.hasOwn(allowed, path)
      )
        throw new OperationalError(ErrorCode.FileConflict, liveCandidateConflict(path));
    const parent_hash = await treeHash(original);
    const checksum = await treeHash(current);
    if (parent_hash === checksum) return answer;
    const candidate = resolve(folder, execution, RunFile.Candidate);
    await writeTree(candidate, current, limits);
    if ((await treeHash(await readTree(candidate, limits))) !== checksum)
      throw new TitanError(ErrorCode.CheckpointChanged, step.id);
    await atomicWrite(resolve(folder, execution, RunFile.CandidateHash), checksum);
    const ordinal =
      Object.values(state.phases).filter(
        (phase) => SavedCommandCaptureSchema.safeParse(phase.answer).data?.candidate,
      ).length + 1;
    return {
      ...answer,
      candidate: { path: relative(run.root, candidate), hash: checksum, parent_hash, ordinal },
    };
  }

  private async falsify(context: PhaseContext, folder: string): Promise<FalsifyResult> {
    const { run, step, state, signal, inputs } = context;
    const refutations: string[] = [];
    const failures: FailureKind[] = [];
    for (const [index, falsifier] of step.falsify.entries()) {
      const candidate = await currentCandidate(run, step, folder);
      const reviewFolder = resolve(folder, `${RunFile.ReviewPrefix}${index}`);
      const cwd = liveRun(run) ? run.project : reviewFolder;
      if (WorkflowField.Script in falsifier) {
        await this.prepareReview(run, step, candidate, reviewFolder);
        const checked = scriptVerdict(
          await this.script(
            context,
            `${ExecutionPhase.FalsifierPrefix}${index}`,
            falsifier.script,
            cwd,
          ),
        );
        if (checked.verdict === Verdict.Refuted) refutations.push(checked.evidence);
        continue;
      }
      const verdict = await this.phases.execute(
        {
          run,
          step,
          state,
          key: `${ExecutionPhase.FalsifierPrefix}${index}`,
          action: falsifier,
          cwd,
          folder,
          inputs,
          candidate: context.candidate,
          signal,
        },
        async () => {
          await this.prepareReview(run, step, candidate, reviewFolder);
          await verifyLiveCandidate(run, candidate, step);
        },
      );
      const parsed = FalsifierAnswerSchema.safeParse(verdict);
      if (!parsed.success)
        throw new OperationalError(ErrorCode.CheckerProtocol, RunnerMessage.MissingVerdict);
      const answer = parsed.data;
      if (answer.verdict === Verdict.Refuted) {
        refutations.push(answer.evidence);
        if (answer.failure) failures.push(answer.failure);
      }
    }
    return { evidence: refutations, failures };
  }

  private async runChecks(context: PhaseContext, work: string): Promise<FalsifyResult> {
    const { run, step } = context;
    const evidence: string[] = [];
    const scripts = this.scripts;
    if (!scripts || !liveRun(run) || !step.checks.length) return { evidence, failures: [] };
    for (const [index, check] of step.checks.entries()) {
      const checked = scriptVerdict(
        await this.script(context, `${ScriptExecution.CheckPrefix}${index}`, check, work),
      );
      if (checked.verdict === Verdict.Refuted) evidence.push(checked.evidence);
    }
    return { evidence, failures: [] };
  }

  private async scriptProof(
    context: PhaseContext,
    index: number,
    command: string,
    work: string,
  ): Promise<FalsifierAnswer> {
    const key = `${ScriptExecution.ProofResultPrefix}${index}`;
    const cached = context.state.phases[key];
    if (cached?.completed) {
      const answer = RecordedScriptAnswerSchema.parse(cached.answer);
      return {
        verdict: answer.answer === ProofAnswer.Proven ? Verdict.Survived : Verdict.Refuted,
        evidence: answer.evidence,
      };
    }
    const phase = `${ScriptExecution.ProofPrefix}${index}${ScriptExecution.ProofSeparator}`;
    const first = scriptVerdict(
      await this.script(context, `${phase}${ScriptExecution.ProofFirst}`, command, work),
    );
    const second =
      context.state.attempt === 1
        ? scriptVerdict(
            await this.script(context, `${phase}${ScriptExecution.ProofRepeat}`, command, work),
          )
        : first;
    const verdict = first.verdict === second.verdict ? first.verdict : Verdict.Refuted;
    const evidence =
      first.verdict === second.verdict ? first.evidence : RunnerMessage.ScriptDiffers;
    const answer = {
      answer: verdict === Verdict.Survived ? ProofAnswer.Proven : ProofAnswer.NotProven,
      evidence,
    };
    const captures = [ScriptExecution.ProofFirst, ScriptExecution.ProofRepeat]
      .map((ordinal) => context.state.phases[`${phase}${ordinal}`])
      .filter((saved) => saved?.completed)
      .map((saved) => SavedCommandCaptureSchema.parse(saved?.answer));
    const output = JSON.stringify({ command, captures });
    const path = resolve(
      stepFolder(context.run, context.step, context.state),
      key + ScriptExecution.ProofOutputSuffix,
    );
    await atomicWrite(path, output);
    const result_hash = await treeHash(
      await readTree(
        await currentCandidate(
          context.run,
          context.step,
          stepFolder(context.run, context.step, context.state),
        ),
        context.run.config.value.limits,
      ),
    );
    const candidate_id = hash(
      JSON.stringify([context.run.run_id, context.step.id, context.state.attempt, result_hash]),
    );
    const report = ScriptProofRecordSchema.parse({
      check_id: hash(JSON.stringify([candidate_id, index, hash(command)])),
      scope: ProofReportFormat.Step,
      kind: VerifyKind.Script,
      step_id: context.step.id,
      part: null,
      candidate: ProofReportFormat.Candidate,
      candidate_id,
      attempt: context.state.attempt,
      phase: key,
      result_hash,
      statement_hash: null,
      command_hash: hash(command),
      checker: VerifyKind.Script,
      checker_version: context.run.runtime_version ?? TitanRelease,
      answer: answer.answer,
      elapsed_ms: captures.reduce((sum, capture) => sum + (capture.elapsed_ms ?? 0), 0),
      output: relative(context.run.root, path),
      output_hash: hash(output),
    });
    context.state.phases[key] = {
      ...initialPhase(),
      completed: true,
      answer: { ...answer, report },
    };
    await this.commit(context.run, RunEventKind.CheckAnswered, {
      step_id: context.step.id,
      phase: key,
      attempt: context.state.attempt,
      ...answer,
      report,
    });
    return { verdict, evidence };
  }

  private async runProofs(context: PhaseContext, work: string): Promise<FalsifyResult> {
    const evidence: string[] = [];
    const checks = context.step.verify.filter((entry) => entry.kind === VerifyKind.Script);
    for (const [index, entry] of checks.entries()) {
      const checked = await this.scriptProof(context, index, entry.run, work);
      if (checked.verdict === Verdict.Refuted) evidence.push(checked.evidence);
    }
    return { evidence, failures: [] };
  }

  private reference(run: Run, step: Step, reference: string): unknown {
    const value = referenceValue(run, reference);
    if (value === undefined)
      throw new TitanError(ErrorCode.MissingOutput, stepReference(step.id, reference));
    return value;
  }

  private inputs(run: Run, step: Step): Record<string, unknown> {
    const inputs: Record<string, unknown> = {};
    for (const [key, reference] of Object.entries(step.inputs))
      inputs[key] = this.reference(run, step, reference);
    return inputs;
  }

  private async parts(context: PhaseContext, folder: string, split: Split): Promise<unknown> {
    const { run, step, state, signal } = context;
    const work = workPath(run, state, folder);
    const done = state.phases[ExecutionPhase.Worker] ?? initialPhase();
    state.phases[ExecutionPhase.Worker] = done;
    if (done.completed) return done.answer;
    assertCaptured(done);
    const items = this.reference(run, step, split.parts);
    if (!Array.isArray(items))
      throw new OperationalError(ErrorCode.MissingOutput, RunnerMessage.SplitNotList);
    const limits = run.config.value.limits;
    const results = await runParts(items, splitWidth(step, limits.max_parallel), (item, index) =>
      this.phases.execute({
        ...context,
        key: `${ExecutionPhase.PartPrefix}${index}`,
        inputs: Object.assign({}, context.inputs, {
          [SplitInput.Part]: item,
          [SplitInput.Index]: index,
        }),
        cwd: work,
        signal,
      }),
    );
    await receiveWorker(context, results, this.commit);
    const candidate = resolve(folder, RunFile.Candidate);
    await writeTree(candidate, await readRunSnapshot(run, work), limits);
    const checksum = await treeHash(await readTree(candidate, limits));
    await atomicWrite(resolve(folder, RunFile.CandidateHash), checksum);
    const phase = state.phases[ExecutionPhase.Worker] ?? initialPhase();
    await sealWorker(context, phase, checksum, this.commit);
    phase.answer = results;
    delete phase.capture_pending;
    phase.completed = true;
    state.phases[ExecutionPhase.Worker] = phase;
    await this.commit(run, RunEventKind.PhaseCompleted, {
      step_id: step.id,
      phase: ExecutionPhase.Worker,
      execution_id: newId(),
    });
    return results;
  }

  private async work(context: PhaseContext, folder: string): Promise<unknown> {
    const { run, step, state } = context;
    if (await restoreCaptured(context, resolve(folder, RunFile.Candidate), this.commit))
      return state.phases[ExecutionPhase.Worker]?.answer;
    if (state.reconciliations && step.reconcile)
      return this.phases.execute(context, () => this.prepare(run, step, state, folder));
    if (WorkflowField.Script in step.do) {
      await this.prepare(run, step, state, folder);
      return this.scriptWork(context, folder, step.do.script);
    }
    if (!step.split)
      return this.phases.execute(context, () => this.prepare(run, step, state, folder));
    await this.prepare(run, step, state, folder);
    return this.parts(context, folder, step.split);
  }

  private async scriptWork(
    context: PhaseContext,
    folder: string,
    command: string,
  ): Promise<unknown> {
    const { run, state, signal } = context;
    const phase = state.phases[ExecutionPhase.Worker] ?? initialPhase();
    state.phases[ExecutionPhase.Worker] = phase;
    if (phase.completed) return phase.answer;
    assertCaptured(phase);
    const capture = await this.script(
      context,
      ExecutionPhase.Worker,
      command,
      workPath(run, state, folder),
    );
    signal.throwIfAborted();
    if (capture.exit_code !== 0)
      throw new OperationalError(ErrorCode.ExecutionInterrupted, scriptVerdict(capture).evidence);
    await receiveWorker(
      context,
      {
        exit_code: capture.exit_code,
        stdout: capture.stdout.toString(FileEncoding.Utf8),
        stderr: capture.stderr.toString(FileEncoding.Utf8),
      },
      this.commit,
    );
    const candidate = resolve(folder, RunFile.Candidate);
    const limits = run.config.value.limits;
    await writeTree(candidate, await readRunSnapshot(run, workPath(run, state, folder)), limits);
    const checksum = await treeHash(await readTree(candidate, limits));
    await atomicWrite(resolve(folder, RunFile.CandidateHash), checksum);
    await sealWorker(context, phase, checksum, this.commit);
    delete phase.capture_pending;
    phase.completed = true;
    state.phases[ExecutionPhase.Worker] = phase;
    await this.commit(run, RunEventKind.PhaseCompleted, {
      step_id: context.step.id,
      phase: ExecutionPhase.Worker,
    });
    return phase.answer;
  }

  private async attempt(
    run: Run,
    step: Step,
    state: NodeState,
    signal: AbortSignal,
    max: number,
  ): Promise<boolean> {
    signal.throwIfAborted();
    if (state.input) await this.verifyInput(run, step, state.input, signal);
    await verifyReconciliation(run, step, state);
    if (await reconcileReceived(run, step, state, this.commit)) return false;
    const folder = stepFolder(run, step, state);
    const inputs = this.inputs(run, step);
    const result = await this.work(
      {
        run,
        step,
        state,
        key: ExecutionPhase.Worker,
        action: workerAction(step, state),
        cwd: workPath(run, state, folder),
        folder,
        inputs,
        candidate: null,
        signal,
      },
      folder,
    );
    const retained = state.reconciliations?.[0]?.phases[ExecutionPhase.Worker]?.answer;
    let worker = result;
    if (step.split && state.reconciliations) worker = retained;
    if (WorkflowField.Script in step.do && state.reconciliations)
      worker = SavedCommandCaptureSchema.parse(retained);
    if (!state.work || !state.input) throw new TitanError(ErrorCode.MissingWorkspace, step.id);
    let candidate = await currentCandidate(run, step, folder);
    if (state.read_paths) await verifyLiveCandidate(run, candidate, step);
    if (await this.files?.reviseReads(run, step)) return false;
    const checking = {
      run,
      step,
      state,
      key: ExecutionPhase.Worker,
      action: step.do,
      cwd: state.work,
      inputs,
      candidate: worker,
      signal,
    };
    const checked = await this.runChecks(checking, state.work);
    const proved = checked.evidence.length ? checked : await this.runProofs(checking, state.work);
    candidate = await currentCandidate(run, step, folder);
    const falsified = proved.evidence.length ? proved : await this.falsify(checking, folder);
    if (await this.files?.reviseReads(run, step)) return false;
    signal.throwIfAborted();
    await recordPersonaQuality(run, step, state, falsified.evidence.length > 0, this.commit);
    if (!falsified.evidence.length) {
      await this.keepCandidate(run, step, state, candidate, worker, signal);
      return true;
    }
    await this.knowledge.discard(run, step, state);
    if (liveRun(run) && accessMode(run, step) === FileAccessMode.Write)
      await reconcileFiles(run, step, state, candidate, this.requests());
    state.evidence.push(...falsified.evidence);
    await this.hub.keep(
      run,
      step,
      state,
      this.owner(step),
      RunHubOutcome.Refuted,
      falsified.evidence,
    );
    state.failures = [...(state.failures ?? []), ...falsified.failures];
    state.refutations++;
    if (state.attempt === max) {
      state.state = StepStatus.Failed;
      await this.commit(run, RunEventKind.StepFailed, { step_id: step.id });
      return true;
    }
    state.attempt++;
    state.input = null;
    state.work = null;
    state.phases = {};
    delete state.read_paths;
    delete state.write_paths;
    delete state.write_inputs;
    delete state.reconciliations;
    await this.commit(run, RunEventKind.ResultRefuted, {
      step_id: step.id,
      attempt: state.attempt,
    });
    return false;
  }

  async execute(run: Run, step: Step, state: NodeState, signal: AbortSignal): Promise<void> {
    assertProofCheckers([...step.verify, ...(run.plan.workflow.verify ?? [])]);
    const max = step.max_attempts ?? run.config.value.defaults.max_attempts;
    while (state.attempt <= max) {
      const work = async () => {
        try {
          return await this.attempt(run, step, state, signal, max);
        } catch (error) {
          if (error instanceof OperationalError && error.code === ErrorCode.FileScopeChanged)
            return false;
          throw error;
        }
      };
      const done = this.files ? await this.files.use(run, step, signal, work) : await work();
      if (done) return;
    }
  }

  private async reviewCandidate(
    context: PhaseContext,
    index: number,
    max: number,
  ): Promise<CandidateOutcome> {
    let outcome: CandidateOutcome = { index, survived: false, evidence: [], result: null };
    for (let attempt = 1; attempt <= max; attempt++) {
      const key = candidateWorkerKey(index, attempt);
      const worker = { ...context, key, candidate: null };
      const folder = resolve(stepFolder(context.run, context.step, context.state), key);
      const snapshot = resolve(folder, RunFile.Candidate);
      const live =
        liveRun(context.run) && accessMode(context.run, context.step) === FileAccessMode.Write;
      const input = resolve(folder, RunFile.Input);
      const verify = () => this.verifyCandidateWork(worker, snapshot);
      const current = context.state.phases[key];
      if (!current?.completed && !(await restoreCaptured(worker, snapshot, this.commit, verify))) {
        if (live && !(await exists(input)))
          await writeTree(
            input,
            await readLiveWriteTree(context.run, context.step),
            context.run.config.value.limits,
          );
        await this.phases.execute(worker, undefined, () =>
          this.captureCandidate(worker, folder, snapshot),
        );
      }
      const result = context.state.phases[key]?.answer;
      const checksum = context.state.phases[key]?.candidate_hash;
      if (!checksum) throw new TitanError(ErrorCode.MissingCheckpoint, key);
      const evidence = await this.candidateReviews(context, key, result, snapshot, checksum);
      if (
        live &&
        (await exists(input)) &&
        !(await this.laterCandidateStarted(context, index, attempt))
      )
        await rollBack(context.run, context.step, input, snapshot, true);
      outcome = { index, phase: key, result, survived: !evidence.length, evidence };
      if (outcome.survived) break;
    }
    return outcome;
  }

  private async laterCandidateStarted(context: PhaseContext, index: number, attempt: number) {
    const { run, step, state } = context;
    const folder = stepFolder(run, step, state);
    return (
      (await exists(resolve(folder, candidateWorkerKey(index, attempt + 1), RunFile.Input))) ||
      (await exists(resolve(folder, candidateWorkerKey(index + 1, 1), RunFile.Input)))
    );
  }

  private async verifyCandidateWork(context: PhaseContext, snapshot: string): Promise<void> {
    const { run, step } = context;
    const retained = await readTree(snapshot, run.config.value.limits);
    const current =
      liveRun(run) && accessMode(run, step) === FileAccessMode.Write
        ? await readLiveWriteTree(run, step)
        : await readRunSnapshot(run, context.cwd);
    if (
      (await treeHash(scoped(run, step, retained))) !== (await treeHash(scoped(run, step, current)))
    )
      throw new OperationalError(ErrorCode.SnapshotChanged, step.id);
  }

  private async captureCandidate(context: PhaseContext, folder: string, snapshot: string) {
    const { run, key, state, step } = context;
    const phase = state.phases[key];
    if (!phase) throw new TitanError(ErrorCode.MissingCheckpoint, key);
    await receiveWorker(context, phase.answer, this.commit);
    const directories = new Set<string>();
    const bindDirectories =
      liveRun(run) && step.falsify.some((action) => WorkflowField.Script in action);
    const files = await readRunSnapshot(
      run,
      context.cwd,
      undefined,
      bindDirectories ? (path) => directories.add(path) : undefined,
    );
    const manifest = bindDirectories
      ? await jsonBytes([...directories].sort(), BoardLimit.RecordBytes)
      : undefined;
    await writeTree(snapshot, files, run.config.value.limits);
    if (manifest) await atomicWrite(resolve(folder, RunFile.CandidateDirectories), manifest);
    const checksum = await candidateChecksum(
      await readTree(snapshot, run.config.value.limits),
      manifest,
    );
    await atomicWrite(resolve(folder, RunFile.CandidateHash), checksum);
    await sealWorker(context, phase, checksum, this.commit);
  }

  private async candidateReviews(
    context: PhaseContext,
    workerKey: string,
    result: unknown,
    snapshot: string,
    checksum: string,
  ) {
    const { run, step, state } = context;
    await verifyCandidate(run, step, snapshot, undefined, checksum);
    const verify = async () => {
      await verifyCandidate(run, step, snapshot, undefined, checksum);
      await this.verifyCandidateWork(context, snapshot);
    };
    const evidence: string[] = [];
    for (const [index, action] of context.step.falsify.entries()) {
      const key = candidateReviewKey(workerKey, index);
      const candidate = { result, hash: checksum };
      const phase = state.phases[key];
      const answer = FalsifierAnswerSchema.parse(
        phase?.completed
          ? phase.answer
          : WorkflowField.Script in action
            ? await this.reviewCandidateScript(context, key, action.script, checksum)
            : await this.phases.execute({ ...context, key, action, candidate }, verify, verify),
      );
      if (WorkflowField.Script in action && phase?.completed && phase.candidate_hash !== checksum)
        throw new OperationalError(ErrorCode.SnapshotChanged, key);
      if (answer.verdict === Verdict.Refuted) evidence.push(answer.evidence);
    }
    return evidence;
  }

  private async reviewCandidateScript(
    context: PhaseContext,
    phase: string,
    script: string,
    checksum: string,
  ) {
    const { run, step, state, signal } = context;
    if (!this.scripts || !this.files || !liveRun(run))
      throw new OperationalError(ErrorCode.ScriptApprovalRequired, RunnerMessage.ScriptApproval);
    const origin = {
      step_id: step.id,
      attempt: state.attempt,
      phase,
      execution_id: newId(),
    };
    state.phases[phase] ??= initialPhase();
    const file_claim = await this.files.bind(run, step, origin);
    try {
      const capture = await this.scripts(script, run.project, signal, {
        run_id: run.run_id,
        ...origin,
        file_claim,
      });
      const answer = scriptVerdict(capture);
      state.phases[phase] = {
        ...initialPhase(),
        execution_id: origin.execution_id,
        file_claim,
        candidate_hash: checksum,
        answer,
        completed: true,
      };
      await this.commit(run, RunEventKind.PhaseCompleted, { ...origin, candidate_hash: checksum });
      return answer;
    } catch (error) {
      if (error instanceof TitanError && error.code === ErrorCode.RequestWaiting)
        state.state = StepStatus.Waiting;
      throw error;
    }
  }

  async executeCandidates(
    run: Run,
    step: Step,
    state: NodeState,
    signal: AbortSignal,
  ): Promise<void> {
    assertBuiltFeatures({ ...run.plan, nodes: [step] });
    const work = () => this.selectCandidates(run, step, state, signal);
    if (this.files) await this.files.use(run, step, signal, work);
    else await work();
  }

  private async selectCandidates(run: Run, step: Step, state: NodeState, signal: AbortSignal) {
    if (!step.judge)
      throw new TitanError(ErrorCode.CheckerProtocol, RunnerMessage.InvalidJudgement);
    const judge = step.judge;
    const folder = stepFolder(run, step, state);
    await this.prepare(run, step, state, folder);
    if (!state.work || !state.input) throw new TitanError(ErrorCode.MissingWorkspace, step.id);
    const files = await this.verifyInput(run, step, state.input, signal);
    const context = {
      run,
      step,
      state,
      signal,
      folder,
      cwd: state.work,
      action: step.do,
      inputs: this.inputs(run, step),
    };
    const selection = await runCandidates(
      step.candidates ?? 1,
      (index) =>
        this.reviewCandidate(
          { ...context, key: ExecutionPhase.Worker, candidate: null },
          index,
          step.max_attempts ?? run.config.value.defaults.max_attempts,
        ),
      (first, second) =>
        this.phases.execute({
          ...context,
          key: judgeKey(first.index, second.index),
          action: { persona: judge, task: personaAction(step.do)?.task ?? step.id },
          candidate: [first, second],
        }),
      1,
    );
    signal.throwIfAborted();
    const kept = selection.candidates.find((candidate) => candidate.index === selection.kept);
    if (kept?.phase) {
      const snapshot = resolve(folder, kept.phase, RunFile.Candidate);
      const checksum = state.phases[kept.phase]?.candidate_hash;
      if (!checksum) throw new TitanError(ErrorCode.MissingCheckpoint, step.id);
      const retained = await readTree(snapshot, run.config.value.limits);
      await verifyCandidate(run, step, snapshot, retained, checksum);
      const after = scoped(run, step, retained);
      const candidateInput = resolve(folder, kept.phase, RunFile.Input);
      const materialize = liveRun(run) && (await exists(candidateInput));
      const before = materialize ? await readTree(candidateInput, run.config.value.limits) : files;
      if (materialize) await rollBack(run, step, snapshot, candidateInput, true);
      state.changes =
        !liveRun(run) || accessMode(run, step) === FileAccessMode.Write
          ? candidateChanges(before, after)
          : {};
      state.snapshot = snapshot;
      state.output = kept.result;
    }
    state.candidate_selection = selection;
    state.refutations = selection.candidates.filter((candidate) => !candidate.survived).length;
    state.evidence = selection.candidates.flatMap((candidate) => candidate.evidence);
    state.state = selection.state;
    await this.commit(run, kept ? RunEventKind.StepPassed : RunEventKind.StepFailed, {
      step_id: step.id,
      attempt: state.attempt,
    });
  }
}

function candidateChanges(before: FileMap, after: FileMap) {
  return Object.fromEntries(
    [...new Set([...Object.keys(before), ...Object.keys(after)])]
      .filter((path) => fileIdentity(before[path]) !== fileIdentity(after[path]))
      .map((path) => [path, fileIdentity(after[path]) ?? null]),
  );
}
