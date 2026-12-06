import { FormalOutcome, IngestionLimits, MutantOutcome } from "@titan/constants";
import type {
  FormalOutcomeValue,
  IngestionCorroboration,
  IngestionEvaluation,
  IngestionEvaluatorItem,
  IngestionMutantInput,
  IngestionSource,
  MutantOutcomeValue,
} from "@titan/types";

export function checkSourceCoverage(claim: string, sources: readonly IngestionSource[]): string[] {
  const omitted: string[] = [];
  for (const source of sources) {
    const match = IngestionLimits.deadlinePattern.exec(source.excerpt);
    const token = match?.[1] ?? match?.[2];
    if (match && token && !claim.includes(token)) omitted.push(match[0]);
  }
  return omitted;
}

export function checkFormalFormula(formula: string | null): FormalOutcomeValue {
  if (!formula) return FormalOutcome.passed;
  if (IngestionLimits.quantifierPattern.test(formula)) return FormalOutcome.unsupported;
  const upper = IngestionLimits.contradictionUpper.exec(formula);
  const lower = IngestionLimits.contradictionLower.exec(formula);
  if (upper && lower && upper[1] === lower[1] && Number(upper[2]) < Number(lower[2]))
    return FormalOutcome.inconsistent;
  return FormalOutcome.passed;
}

export function checkEvaluatorBatch(
  expectedSize: number,
  items: readonly IngestionEvaluatorItem[],
): boolean {
  if (items.length !== expectedSize) return false;
  return items.every(
    (entry) =>
      Number.isFinite(entry.probability) && entry.probability >= 0 && entry.probability <= 1,
  );
}

function isCompatibleWeakening(claim: string, mutantText: string): boolean {
  const claimBound = IngestionLimits.boundaryPattern.exec(claim)?.[1];
  const mutantBound = IngestionLimits.boundaryPattern.exec(mutantText)?.[1];
  return (
    claimBound !== undefined &&
    mutantBound !== undefined &&
    Number(mutantBound) > Number(claimBound)
  );
}

function classifyMutant(claim: string, mutant: IngestionMutantInput): MutantOutcomeValue {
  if (
    (IngestionLimits.negatedModalPattern.test(claim) &&
      IngestionLimits.doubleNegationPattern.test(mutant.text)) ||
    IngestionLimits.identifierPattern.test(mutant.text)
  )
    return MutantOutcome.excluded;
  if (isCompatibleWeakening(claim, mutant.text)) return MutantOutcome.excluded;
  if (!mutant.contradictsClaim) return MutantOutcome.equivalent;
  return mutant.killed ? MutantOutcome.killed : MutantOutcome.survived;
}

export function evaluateCandidate(
  claim: string,
  formula: string | null,
  mutants: readonly IngestionMutantInput[],
  expectedBatchSize: number,
  evaluatorBatch: readonly IngestionEvaluatorItem[],
): IngestionEvaluation {
  const formalOutcome = checkFormalFormula(formula);
  const evaluatorValid = checkEvaluatorBatch(expectedBatchSize, evaluatorBatch);
  const outcomes = mutants.map((mutant) => ({
    id: mutant.id,
    outcome: classifyMutant(claim, mutant),
  }));
  const killedCount = outcomes.filter((entry) => entry.outcome === MutantOutcome.killed).length;
  const survivedCount = outcomes.filter((entry) => entry.outcome === MutantOutcome.survived).length;
  const equivalentCount = outcomes.filter(
    (entry) => entry.outcome === MutantOutcome.equivalent,
  ).length;
  const excludedCount = outcomes.filter((entry) => entry.outcome === MutantOutcome.excluded).length;
  const unresolvedCount = outcomes.filter(
    (entry) => entry.outcome === MutantOutcome.unresolved,
  ).length;
  const eligible = killedCount + survivedCount;
  return {
    formalOutcome,
    evaluatorValid,
    killedCount,
    survivedCount,
    equivalentCount,
    excludedCount,
    unresolvedCount,
    unassessed: eligible === 0,
    outcomes,
    time: Date.now(),
  };
}

function sourcesLinked(left: IngestionSource, right: IngestionSource): boolean {
  return (
    left.origin === right.origin ||
    left.sourceDigest === right.sourceDigest ||
    left.copiedFromId === right.id ||
    right.copiedFromId === left.id
  );
}

export function computeCorroboration(
  sources: readonly IngestionSource[],
  hasContradiction: boolean,
): IngestionCorroboration {
  const visited = new Set<number>();
  let independentGroups = 0;
  let eligibleGroups = 0;
  for (let start = 0; start < sources.length; start++) {
    if (visited.has(start)) continue;
    independentGroups++;
    if (visitCorroborationGroup(sources, start, visited)) eligibleGroups++;
  }
  return { independentGroups, eligibleGroups, hasContradiction, time: Date.now() };
}

function visitCorroborationGroup(
  sources: readonly IngestionSource[],
  start: number,
  visited: Set<number>,
): boolean {
  const queue = [start];
  visited.add(start);
  let hasEligible = false;
  while (queue.length > 0) {
    const current = queue.shift();
    const source = current === undefined ? undefined : sources[current];
    if (!source) continue;
    if (source.eligible && !source.retracted) hasEligible = true;
    enqueueLinked(sources, source, visited, queue);
  }
  return hasEligible;
}

function enqueueLinked(
  sources: readonly IngestionSource[],
  source: IngestionSource,
  visited: Set<number>,
  queue: number[],
): void {
  for (let next = 0; next < sources.length; next++) {
    const candidate = sources[next];
    if (visited.has(next) || !candidate || !sourcesLinked(source, candidate)) continue;
    visited.add(next);
    queue.push(next);
  }
}
