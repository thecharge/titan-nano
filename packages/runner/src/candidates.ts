import { ErrorCode, ExecutionPhase, JudgeWinner, StepStatus, TextSymbol } from "@titan/constants";
import { all } from "@titan/core";
import { OperationalError } from "@titan/errors";
import { RunnerMessage } from "@titan/messages";
import {
  type CandidateAttempt,
  type CandidateJudge,
  type CandidateOutcome,
  type CandidateRecord,
  JudgeAnswerSchema,
  type Judgement,
  type Run,
  type Step,
  type StepAction,
} from "@titan/types";

const judgePrefix = `${ExecutionPhase.FalsifierPrefix}${TextSymbol.Dot}`;

export function judgeKey(first: number, second: number): string {
  return judgePrefix + [first, second].join(TextSymbol.Dot);
}

export function isJudgeKey(key: string): boolean {
  return key.startsWith(judgePrefix);
}

export function candidateWorkerKey(index: number, attempt: number): string {
  return ExecutionPhase.PartPrefix + [index, attempt].join(TextSymbol.Dot);
}

export function candidateReviewKey(workerKey: string, index: number): string {
  return ExecutionPhase.FalsifierPrefix + [workerKey, index].join(TextSymbol.Dot);
}

export function ordinaryReviewIndex(step: Step, key: string): number | undefined {
  if ((step.candidates ?? 1) > 1 || !key.startsWith(ExecutionPhase.FalsifierPrefix))
    return undefined;
  const index = Number(key.slice(ExecutionPhase.FalsifierPrefix.length));
  if (
    Number.isSafeInteger(index) &&
    index >= 0 &&
    index < step.falsify.length &&
    key === `${ExecutionPhase.FalsifierPrefix}${index}`
  )
    return index;
}

export function candidateAttempts(run: Run, step: Step): number {
  return step.max_attempts ?? run.config.value.defaults.max_attempts;
}

export function candidatePhaseAction(run: Run, step: Step, key: string): StepAction | undefined {
  const count = step.candidates ?? 1;
  if (count <= 1) return undefined;
  if (isJudgeKey(key)) {
    const [, firstText, secondText] = key.split(TextSymbol.Dot);
    const first = Number(firstText);
    const second = Number(secondText);
    if (
      step.judge &&
      Number.isSafeInteger(first) &&
      Number.isSafeInteger(second) &&
      first >= 0 &&
      first < second &&
      second < count &&
      key === judgeKey(first, second)
    )
      return { persona: step.judge, task: step.id };
    return undefined;
  }
  const isReview = key.startsWith(ExecutionPhase.FalsifierPrefix);
  const worker = isReview ? key.slice(ExecutionPhase.FalsifierPrefix.length) : key;
  if (!worker.startsWith(ExecutionPhase.PartPrefix)) return undefined;
  const [indexText, attemptText, reviewText] = worker
    .slice(ExecutionPhase.PartPrefix.length)
    .split(TextSymbol.Dot);
  const index = Number(indexText);
  const attempt = Number(attemptText);
  if (
    !Number.isSafeInteger(index) ||
    !Number.isSafeInteger(attempt) ||
    index < 0 ||
    index >= count ||
    attempt < 1 ||
    attempt > candidateAttempts(run, step)
  )
    return undefined;
  const workerKey = candidateWorkerKey(index, attempt);
  if (key === workerKey) return step.do;
  const review = Number(reviewText);
  if (!Number.isSafeInteger(review) || review < 0 || review >= step.falsify.length)
    return undefined;
  const action = step.falsify[review];
  if (isReview && action && key === candidateReviewKey(workerKey, review)) return action;
}

export async function runCandidates(
  count: number,
  attempt: CandidateAttempt,
  judge: CandidateJudge,
  concurrency = count,
): Promise<CandidateRecord> {
  const candidates = await all(
    Array.from({ length: count }, (_, index) => () => attempt(index)),
    concurrency,
  );
  const survivors = candidates.filter((candidate) => candidate.survived);
  const judgements: Judgement[] = [];
  let winner: CandidateOutcome | undefined = survivors[0];
  for (const next of survivors.slice(1)) {
    if (!winner) break;
    const parsed = JudgeAnswerSchema.safeParse(await judge(winner, next));
    if (!parsed.success)
      throw new OperationalError(ErrorCode.CheckerProtocol, RunnerMessage.InvalidJudgement);
    const kept = parsed.data.winner === JudgeWinner.First ? winner : next;
    judgements.push({
      first: winner.index,
      second: next.index,
      kept: kept.index,
      reason: parsed.data.reason,
    });
    winner = kept;
  }
  return {
    state: winner ? StepStatus.Passed : StepStatus.Failed,
    candidates,
    judgements,
    kept: winner ? winner.index : null,
  };
}
