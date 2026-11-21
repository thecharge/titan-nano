import { resolve } from "node:path";
import { executionNode } from "@titan/board";
import { createSecretScanner } from "@titan/config";
import {
  ErrorCode,
  ExecutionPhase,
  FileAccessMode,
  GoalExecution,
  PathPart,
  RequestKind,
  RunEventKind,
  RunFile,
  RunStatus,
  ScriptExecution as Script,
  ScriptSandbox,
  TextSymbol,
  VerifyKind,
  WorkflowField,
  WorkspaceModeSetting,
} from "@titan/constants";
import { hash } from "@titan/core";
import { OperationalError, TitanError } from "@titan/errors";
import { RunnerMessage, ScriptSandboxMessage } from "@titan/messages";
import {
  captureCommand,
  ownedCommandProcesses,
  scriptSandbox,
  withLiveScriptGuard,
} from "@titan/process";
import {
  Capacity,
  candidatePhaseAction,
  type Engine,
  verifyCandidateScriptInputs,
} from "@titan/runner";
import {
  type CommandCapture,
  type CommandProcessPort,
  type Run,
  type ScriptCheck,
  type ScriptExecution,
  ScriptExecutionSchema,
  type Step,
} from "@titan/types";

function candidateBinding(run: Run, step: Step, execution: ScriptExecution) {
  const phase = execution.phase;
  const workerKey = phase.slice(
    ExecutionPhase.FalsifierPrefix.length,
    phase.lastIndexOf(TextSymbol.Dot),
  );
  const state = executionNode(run, step.id);
  const worker = state?.phases[workerKey];
  const action = candidatePhaseAction(run, step, phase);
  const claim = execution.file_claim;
  if (
    !step.files?.length ||
    !claim ||
    !phase.startsWith(ExecutionPhase.FalsifierPrefix) ||
    !action ||
    !(WorkflowField.Script in action) ||
    !state ||
    !worker?.completed ||
    !worker.candidate_hash ||
    !worker.execution_id ||
    (run.config.value.workspace?.mode ?? WorkspaceModeSetting.Live) !== WorkspaceModeSetting.Live
  )
    throw new TitanError(ErrorCode.PermissionDenied, RunnerMessage.ScriptApproval);
  const paths = [...new Set([...claim.paths, ...(claim.read_paths ?? [])])].sort();
  return {
    action,
    paths,
    verify: verifyCandidateScriptInputs.bind(
      null,
      run,
      step,
      state,
      workerKey,
      worker.candidate_hash,
      paths,
    ),
    candidate: worker.candidate_hash,
    generation: state.reconciliations?.length ?? 0,
    claimant: hash(
      JSON.stringify([
        run.run_id,
        run.client_id,
        worker.execution_id,
        claim.mode,
        claim.paths,
        claim.read_paths,
      ]),
    ),
  };
}

function authorized(engine: Engine, execution: ScriptExecution, script: string, cwd: string) {
  const run = engine.get(execution.run_id);
  const step: Step | undefined =
    execution.step_id === GoalExecution.Id
      ? {
          id: GoalExecution.Id,
          do: { script: TextSymbol.Empty },
          verify: run.plan.workflow.verify ?? [],
          checks: [],
          falsify: [],
          inputs: {},
        }
      : run.plan.nodes.find((entry) => entry.id === execution.step_id);
  const state = executionNode(run, execution.step_id);
  if (
    !step ||
    !state?.work ||
    state.attempt !== execution.attempt ||
    (run.state !== RunStatus.Running && run.state !== RunStatus.Recovering)
  )
    throw new TitanError(ErrorCode.PermissionDenied, RunnerMessage.ScriptApproval);
  const phase = execution.phase;
  const binding = (step.candidates ?? 1) > 1 ? candidateBinding(run, step, execution) : undefined;
  if (binding) {
    if (binding.action.script !== script || resolve(cwd) !== run.project)
      throw new TitanError(ErrorCode.PermissionDenied, RunnerMessage.ScriptApproval);
    engine.validateFileExecution(execution);
    const timeout_ms = Math.ceil(
      (binding.action.timeout_s ?? Script.ActionTimeoutSeconds) * Script.MillisecondsPerSecond,
    );
    return { run, binding, timeout_ms, paths: [] };
  }
  let command: string | undefined;
  let timeout_ms = Script.ActionTimeoutSeconds * Script.MillisecondsPerSecond;
  let directory = state.work;
  if (phase === ExecutionPhase.Worker && WorkflowField.Script in step.do) {
    command = step.do.script;
    timeout_ms = Math.ceil(
      (step.do.timeout_s ?? Script.ActionTimeoutSeconds) * Script.MillisecondsPerSecond,
    );
  }
  if (phase.startsWith(Script.CheckPrefix))
    command = step.checks[Number(phase.slice(Script.CheckPrefix.length))];
  if (phase.startsWith(Script.ProofPrefix)) {
    const index = Number(phase.slice(Script.ProofPrefix.length).split(Script.ProofSeparator)[0]);
    const proof = step.verify[index];
    command = proof?.kind === VerifyKind.Script ? proof.run : undefined;
    if (proof?.kind === VerifyKind.Script)
      timeout_ms = Math.ceil(
        (proof.timeout_s ?? Script.ProofTimeoutSeconds) * Script.MillisecondsPerSecond,
      );
  }
  if (phase.startsWith(ExecutionPhase.FalsifierPrefix)) {
    const index = Number(phase.slice(ExecutionPhase.FalsifierPrefix.length));
    const action = step.falsify[index];
    command = action && WorkflowField.Script in action ? action.script : undefined;
    if (action && WorkflowField.Script in action)
      timeout_ms = Math.ceil(
        (action.timeout_s ?? Script.ActionTimeoutSeconds) * Script.MillisecondsPerSecond,
      );
    directory =
      (run.config.value.workspace?.mode ?? WorkspaceModeSetting.Live) === WorkspaceModeSetting.Live
        ? run.project
        : resolve(
            run.root,
            RunFile.Steps,
            step.id,
            `${RunFile.AttemptPrefix}${state.attempt}`,
            `${RunFile.ReviewPrefix}${index}`,
          );
  }
  if (command !== script || resolve(cwd) !== resolve(directory))
    throw new TitanError(ErrorCode.PermissionDenied, RunnerMessage.ScriptApproval);
  engine.validateFileExecution(execution);
  return {
    run,
    timeout_ms,
    paths:
      execution.file_claim?.mode === FileAccessMode.Read
        ? []
        : (execution.file_claim?.paths ??
          [...(step.files ?? [PathPart.Current]), ...(state.write_paths ?? [])].map((path) =>
            resolve(cwd, path),
          )),
  };
}

export function scopedScripts(
  owner: () => Engine,
  active: number,
  pending: number,
  processes: CommandProcessPort = ownedCommandProcesses,
  platform: string = process.platform,
): ScriptCheck {
  const capacity = new Capacity(active, pending);
  return async (script, cwd, signal, input) => {
    const parsed = ScriptExecutionSchema.safeParse(input);
    if (!parsed.success)
      throw new TitanError(ErrorCode.PermissionDenied, RunnerMessage.ScriptApproval);
    const execution = parsed.data;
    const engine = owner();
    const { run, binding, timeout_ms, paths } = authorized(engine, execution, script, cwd);
    if (binding && platform !== ScriptSandbox.Linux)
      throw new OperationalError(
        ErrorCode.PermissionDenied,
        ScriptSandboxMessage.ReadClaimPlatform,
      );
    const scope = {
      operation: Script.Operation,
      resource: execution.step_id,
      content_hashes: {
        command: hash(script),
        config: run.config.hash,
        ...(binding ? { candidate: binding.candidate, claimant: binding.claimant } : {}),
      },
      arguments: [script, resolve(cwd), execution.phase, String(execution.attempt)],
      environment_names: [],
    };
    const id = Script.RequestPrefix + hash(JSON.stringify(scope));
    const ledger = engine.requests;
    const request =
      (await ledger.list(run.run_id)).find((entry) => entry.request_id === id) ??
      (await ledger.open(run.run_id, {
        request_id: id,
        kind: RequestKind.Action,
        scope,
        origin: { client_id: run.client_id, harness_session_id: null },
        expires_at: Date.now() + Script.ExpiresMs,
      }));
    if (request.answer === null)
      throw new OperationalError(ErrorCode.RequestWaiting, RunnerMessage.ScriptApproval);
    return capacity.use(
      run.run_id,
      signal,
      async () => {
        await ledger.approved(run.run_id, id, RequestKind.Action, scope);
        const current = authorized(engine, execution, script, cwd).binding;
        if (
          current?.candidate !== binding?.candidate ||
          current?.claimant !== binding?.claimant ||
          current?.generation !== binding?.generation
        )
          throw new TitanError(ErrorCode.PermissionDenied, RunnerMessage.ScriptApproval);
        signal.throwIfAborted();
        const receipt = {
          request_id: id,
          ...(current ? { candidate_hash: current.candidate } : {}),
        };
        const sandbox = await scriptSandbox(
          cwd,
          paths,
          (run.runtime_paths ?? []).map((path) => resolve(run.project, path)),
          script,
          platform,
        );
        let result: CommandCapture;
        try {
          const execute = async (activeSignal: AbortSignal) => {
            await engine.recordScript(execution, RunEventKind.ScriptStarted, receipt);
            return captureCommand(sandbox.command, cwd, { timeout_ms }, activeSignal, processes);
          };
          result = current
            ? await withLiveScriptGuard(
                current.paths,
                signal,
                (watchDirectory) => {
                  const latest = authorized(engine, execution, script, cwd).binding;
                  if (
                    latest?.candidate !== current.candidate ||
                    latest.claimant !== current.claimant ||
                    latest.generation !== current.generation
                  )
                    throw new TitanError(ErrorCode.PermissionDenied, RunnerMessage.ScriptApproval);
                  return current.verify(watchDirectory);
                },
                execute,
              )
            : await execute(signal);
        } finally {
          await sandbox.close();
        }
        const scanner = createSecretScanner();
        scanner.accept(result.stdout);
        scanner.accept(result.stderr);
        await engine.recordScript(execution, RunEventKind.ScriptCompleted, {
          ...receipt,
          exit_code: result.exit_code,
        });
        return result;
      },
      { max_parallel: run.config.value.limits.max_parallel },
    );
  };
}
