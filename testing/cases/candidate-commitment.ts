import { Backend } from "@titan/constants";
import { positive, rejected } from "@titan/test-factories";

export const candidateCommitmentRecoveryCases = {
  positive: [
    positive("legacy root retains sidecar verification", [false, false, true], true),
    positive("legacy parent retains sidecar verification", [true, false, true], true),
    positive("root candidate retains its committed bytes", [false, false], true),
    positive("parent candidate retains its committed bytes", [true, false], true),
  ],
  negative: [
    rejected("legacy root refuses changed bytes with unchanged sidecar", [false, true, true], true),
    rejected(
      "legacy parent refuses changed bytes with unchanged sidecar",
      [true, true, true],
      true,
    ),
    rejected("root bytes and sidecar cannot replace the committed candidate", [false, true], true),
    rejected("parent bytes and sidecar cannot replace the committed candidate", [true, true], true),
  ],
};

export const candidateCommitmentProcessCases = {
  positive: [
    positive("Codex resumes the committed candidate after restart", [Backend.Codex, false], true),
    positive("Claude resumes the committed candidate after restart", [Backend.Claude, false], true),
  ],
  negative: [
    rejected("Codex rejects replacement candidate and sidecar", [Backend.Codex, true], true),
    rejected("Claude rejects replacement candidate and sidecar", [Backend.Claude, true], true),
  ],
};

export const candidateScopeCase = positive(
  "an independent live candidate finishes while an overlapping candidate waits",
  [[1], 1, undefined, true],
  true,
);

export const candidateDispatchCases = {
  positive: [
    positive("the judge keeps B from two survivors", [[0, 1], 1], true),
    positive("B survives without invoking the judge", [[1], 1], true),
    positive("a captured live worker resumes without dispatch", [[1], 1, true], true),
    positive("a completed live review replays after the next capture", [[1], 1, false], true),
    candidateScopeCase,
  ],
  negative: [
    rejected("no survivors leave the step failed", [[], null], true),
    rejected("A survives without invoking the judge", [[0], 0], true),
  ],
};

export const candidateCommitmentPhaseCases = {
  positive: [
    positive("legacy phase can omit its candidate commitment", [undefined], true),
    positive("new candidate commitment is a SHA-256 digest", ["a".repeat(64)], true),
  ],
  negative: [
    rejected("empty candidate commitment is refused", [""], false),
    rejected("malformed candidate commitment is refused", ["z".repeat(64)], false),
  ],
};

export const candidateCommitmentPublicationCases = {
  positive: [
    positive("ordinary candidate retains its digest through publication", [false, false], true),
    positive("executable candidate retains its digest through publication", [true, false], true),
  ],
  negative: [
    rejected("checker cannot replace ordinary candidate and sidecar", [false, true], true),
    rejected("checker cannot replace executable candidate and sidecar", [true, true], true),
  ],
};

export const candidateEngineSelectionCases = {
  positive: [
    positive(
      "the judge keeps the second candidate and publishes its bytes",
      [[0, 1], 1, false, 7],
      true,
    ),
    positive("the second review resumes without rerunning its worker", [[1], 1, true, 9], true),
    positive(
      "the second candidate resumes from its sealed capture without rerunning its worker",
      [[1], 1, true, 8, false, true],
      true,
    ),
  ],
  negative: [
    rejected("both candidates exhaust their reviews", [[], null, false, 8], true),
    rejected("an invalid judgement blocks publication", [[0, 1], null, false, 5, true], true),
  ],
};

export const candidateLiveScriptCases = {
  positive: [
    positive(
      "live script reads its candidate while a sibling is edited",
      ["disjoint", false],
      true,
    ),
    positive(
      "live script uses the retained approval request after restart",
      ["disjoint", true],
      true,
    ),
  ],
  negative: [
    rejected("an in-place editor save blocks a running candidate check", ["write", false], true),
    rejected("an atomic editor save blocks a running candidate check", ["replace", false], true),
  ],
};

export const candidateScriptEngineCases = {
  positive: [
    positive("each candidate waits for its own script approval", [false, "none"], true),
    positive("reloaded approval continues into the candidate reviewer", [true, "none"], true),
    positive("an approved directory claim reads the live candidate", [true, "directory"], true),
    positive(
      "reloaded legacy approval runs with generated workspace files retained",
      [true, "retain-generated"],
      true,
    ),
  ],
  negative: [
    rejected("an external edit blocks dispatch and is preserved", [true, "file"], true),
    rejected("macOS refuses a live candidate script before approval", [false, "mac"], true),
    rejected(
      "removing a nested empty directory between inventory scans blocks capture",
      [false, "directory-scan"],
      true,
    ),
    rejected(
      "removing a sealed empty directory while approval is pending blocks dispatch after restart",
      [true, "directory-removed"],
      true,
    ),
    rejected(
      "a transient entry in a nested empty directory blocks script publication",
      [false, "directory-transient"],
      true,
    ),
    rejected(
      "replacing and restoring a directory entry blocks script publication",
      [false, "directory-replaced"],
      true,
    ),
  ],
};
