import { ScriptSandbox, VectorIndexSetup as Setup } from "@titan/constants";
import { positive, rejected } from "@titan/test-factories";

const stored = { opened: true, wrote: true, count: 1, top: true, score: 1 };
const removed = { ...stored, count: 0, top: false, score: null };
const oversize = { ...removed, wrote: false };
const garbage = { ...oversize, opened: false };

export const vectorIndexCases = {
  positive: [
    positive("a stored vector is its own nearest hit", [Setup.Stored], stored),
    positive("a removed vector is no longer a hit", [Setup.Removed], removed),
    positive(
      "macOS finds stored vectors without an SQLite extension",
      [Setup.Stored, ScriptSandbox.Mac],
      stored,
    ),
    positive("macOS removes stored vectors", [Setup.Removed, ScriptSandbox.Mac], removed),
    positive(
      "macOS keeps the nearest hit when the result limit is one",
      [Setup.Ranked, ScriptSandbox.Mac],
      stored,
    ),
  ],
  negative: [
    rejected("a vector longer than the table is refused", [Setup.Oversize], oversize),
    rejected("a file that is not a database does not open", [Setup.Garbage], garbage),
    rejected("macOS refuses oversized vectors", [Setup.Oversize, ScriptSandbox.Mac], oversize),
    rejected(
      "macOS refuses a damaged vector database",
      [Setup.Garbage, ScriptSandbox.Mac],
      garbage,
    ),
  ],
};
