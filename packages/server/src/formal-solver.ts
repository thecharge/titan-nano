import { FormalVerdict, ReliabilityLimits, Text } from "@titan/constants";
import {
  type FormalSolveInput,
  FormalSolveInputSchema,
  type FormalSolveResult,
  FormalSolveResultSchema,
  SolverStdoutSchema,
} from "@titan/types";

export async function runIsolatedFormalSolver(input: unknown): Promise<FormalSolveResult> {
  const request = FormalSolveInputSchema.parse(input);
  const started = Date.now();
  const allClauses = [...request.baseClauses, ...request.candidateClauses];
  const allLiterals = allClauses.flat();
  if (allLiterals.some((literal) => ReliabilityLimits.quantifierPattern.test(literal))) {
    return FormalSolveResultSchema.parse({
      verdict: FormalVerdict.unsupportedQuantifier,
      variables: 0,
      clauses: allClauses.length,
      isolatedProcess: true,
      durationMs: Date.now() - started,
    });
  }
  const variables = new Set(
    allLiterals.map((literal) => literal.replace(ReliabilityLimits.negationPattern, Text.empty)),
  );
  if (allClauses.length > request.maxClauses || variables.size > request.maxVariables) {
    return FormalSolveResultSchema.parse({
      verdict: FormalVerdict.resourceLimited,
      variables: variables.size,
      clauses: allClauses.length,
      isolatedProcess: true,
      durationMs: Date.now() - started,
    });
  }
  return invokeSolverSubprocess(request, allClauses.length, started);
}

async function invokeSolverSubprocess(
  request: FormalSolveInput,
  clauseCount: number,
  started: number,
): Promise<FormalSolveResult> {
  const child = Bun.spawn(
    [process.execPath, ...ReliabilityLimits.solverFlags, ReliabilityLimits.solverScript],
    {
      stdin: ReliabilityLimits.pipe,
      stdout: ReliabilityLimits.pipe,
      stderr: ReliabilityLimits.pipe,
      env: { [ReliabilityLimits.pathKey]: ReliabilityLimits.safePath },
    },
  );
  child.stdin.write(JSON.stringify(request));
  await child.stdin.end();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    child.kill(ReliabilityLimits.kill);
  }, request.timeoutMs);
  const stdout = await new Response(child.stdout).text();
  await child.exited;
  clearTimeout(timer);
  if (timedOut) {
    return FormalSolveResultSchema.parse({
      verdict: FormalVerdict.timedOut,
      variables: 0,
      clauses: clauseCount,
      isolatedProcess: true,
      durationMs: Date.now() - started,
    });
  }
  const parsed = SolverStdoutSchema.parse(JSON.parse(stdout.trim()));
  return FormalSolveResultSchema.parse({
    verdict: parsed.verdict,
    variables: parsed.variables,
    clauses: clauseCount,
    isolatedProcess: true,
    durationMs: Date.now() - started,
  });
}
