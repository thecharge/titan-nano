import { positive, rejected } from "@titan/test-factories";

export const requestTurnCrossRunCases = {
  positive: [
    positive("a later Claude run resumes while the Codex run waits", [false, false], true),
    positive("a later Codex run resumes while the Claude run waits", [true, false], true),
    positive(
      "the daemon gives both requests the same ID at creation and the newer Claude run resumes first",
      [false, false, true],
      true,
    ),
    positive(
      "the daemon gives both requests the same ID at creation and the older Codex run resumes first",
      [true, false, true],
      true,
    ),
  ],
  negative: [
    rejected("a Claude request id cannot answer the Codex run", [false, true], true),
    rejected("a Codex request id cannot answer the Claude run", [true, true], true),
  ],
};

export const requestTurnParallelCases = {
  positive: [
    positive(
      "parallel Codex and Claude workers continue independently across restart",
      [false, false],
      true,
    ),
    positive(
      "parallel Codex and Claude checkers continue independently in reverse order",
      [true, false],
      true,
    ),
  ],
  negative: [
    rejected(
      "unanswered parallel workers cannot spend executions or release their join",
      [false, true],
      true,
    ),
    rejected(
      "unanswered parallel checkers cannot spend executions or release their join",
      [true, true],
      true,
    ),
  ],
};
