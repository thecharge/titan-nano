import { createHash } from "node:crypto";
import {
  ScriptExecutionLimits,
  ScriptExecutionStatus,
  ScriptLanguage,
  Text,
} from "@titan/constants";
import { ScriptExecutionMessages } from "@titan/messages";
import type { ScriptProfile, ScriptRunOutcome } from "@titan/types";

export function probeScriptProfiles(): ScriptProfile[] {
  return [
    {
      language: ScriptLanguage.python,
      executable: ScriptExecutionLimits.pythonBin,
      available: Bun.which(ScriptExecutionLimits.pythonBin) !== null,
    },
    {
      language: ScriptLanguage.typescript,
      executable: ScriptExecutionLimits.bunBin,
      available: Bun.which(ScriptExecutionLimits.bunBin) !== null,
    },
    {
      language: ScriptLanguage.javascript,
      executable: ScriptExecutionLimits.bunBin,
      available: Bun.which(ScriptExecutionLimits.bunBin) !== null,
    },
    {
      language: ScriptLanguage.sql,
      executable: ScriptExecutionLimits.sqlProfile,
      available: true,
    },
  ];
}

export async function runBoundScript(
  language: string,
  code: string,
  stdinText: string,
  timeoutMs: number,
): Promise<ScriptRunOutcome> {
  const command = resolveCommand(language, code);
  if (!command) return unavailableOutcome();
  return runChildProcess(command, stdinText, timeoutMs);
}

function resolveCommand(language: string, code: string): string[] | null {
  const isPython = language === ScriptLanguage.python;
  const isBun = language === ScriptLanguage.typescript || language === ScriptLanguage.javascript;
  const bin = isPython
    ? Bun.which(ScriptExecutionLimits.pythonBin)
    : isBun
      ? process.execPath
      : null;
  if (!bin) return null;
  return isPython
    ? [bin, ScriptExecutionLimits.pythonIsolatedFlag, ScriptExecutionLimits.pythonCodeFlag, code]
    : [bin, ScriptExecutionLimits.bunEvalFlag, code];
}

function unavailableOutcome(): ScriptRunOutcome {
  return {
    status: ScriptExecutionStatus.unavailable,
    exitCode: null,
    stdout: Text.empty,
    stderr: ScriptExecutionMessages.unavailableToolchain,
    outputSha256: sha256(Text.empty),
    durationMs: 0,
  };
}

async function runChildProcess(
  command: readonly string[],
  stdinText: string,
  timeoutMs: number,
): Promise<ScriptRunOutcome> {
  const started = Date.now();
  const child = Bun.spawn([...command], {
    env: {
      [ScriptExecutionLimits.envPath]: process.env.PATH ?? ScriptExecutionLimits.defaultPath,
      [ScriptExecutionLimits.envHome]: ScriptExecutionLimits.defaultTmp,
      [ScriptExecutionLimits.envTmp]: ScriptExecutionLimits.defaultTmp,
    },
    stdin: ScriptExecutionLimits.pipe,
    stdout: ScriptExecutionLimits.pipe,
    stderr: ScriptExecutionLimits.pipe,
    timeout: timeoutMs,
  });
  child.stdin.write(stdinText);
  await child.stdin.end();
  const [stdout, stderr, exitCode] = await readProcessResult(child);
  const timedOut = child.signalCode !== null;
  const status = timedOut
    ? ScriptExecutionStatus.timedOut
    : exitCode === 0
      ? ScriptExecutionStatus.completed
      : ScriptExecutionStatus.failed;
  const finalStderr = timedOut && !stderr ? ScriptExecutionMessages.timedOut : stderr;
  return {
    status,
    exitCode,
    stdout,
    stderr: finalStderr,
    outputSha256: sha256(stdout),
    durationMs: Math.max(0, Date.now() - started),
  };
}

async function readProcessResult(
  child: ReturnType<typeof Bun.spawn>,
): Promise<[string, string, number | null]> {
  const stdoutText =
    child.stdout instanceof ReadableStream ? await new Response(child.stdout).text() : Text.empty;
  const stderrText =
    child.stderr instanceof ReadableStream ? await new Response(child.stderr).text() : Text.empty;
  const exitCode = await child.exited;
  return [sliceText(stdoutText), sliceText(stderrText), exitCode];
}

function sliceText(value: string): string {
  return value.slice(0, ScriptExecutionLimits.maxOutputBytes);
}

function sha256(value: string): string {
  return createHash(Text.sha256).update(value).digest(Text.hex);
}
