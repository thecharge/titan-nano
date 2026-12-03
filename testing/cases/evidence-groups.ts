import { EvidenceGroupLimit } from "@titan/constants";
import { negative, positive, rejected } from "@titan/test-factories";

const first = "a".repeat(64);
const second = "b".repeat(64);
const third = "c".repeat(64);
const sourceA = { id: "a", digest: first, origins: ["origin-one"], eligible: true };
const sourceB = { id: "b", digest: second, origins: ["origin-two"], eligible: true };
const bridge = {
  id: "bridge",
  digest: third,
  origins: ["origin-one", "origin-two"],
  eligible: false,
};

export const evidenceGroupCases = {
  positive: [
    positive(
      "independent sources remain separate",
      [[sourceA, sourceB]],
      [
        { sources: ["a"], eligible: ["a"] },
        { sources: ["b"], eligible: ["b"] },
      ],
    ),
    positive("inactive history alone supplies no corroboration", [[bridge]], []),
    positive("empty graph supplies no corroboration", [[]], []),
    positive(
      "order does not change connected groups",
      [[sourceB, bridge, sourceA]],
      [{ sources: ["a", "b", "bridge"], eligible: ["a", "b"] }],
    ),
    positive(
      "bounded maximum sources are accepted",
      [
        Array.from({ length: EvidenceGroupLimit.Sources }, (_, index) => ({
          id: `source-${index.toString().padStart(3, "0")}`,
          digest: first,
          origins: ["same-origin"],
          eligible: true,
        })),
      ],
      [
        {
          sources: Array.from(
            { length: EvidenceGroupLimit.Sources },
            (_, index) => `source-${index.toString().padStart(3, "0")}`,
          ),
          eligible: Array.from(
            { length: EvidenceGroupLimit.Sources },
            (_, index) => `source-${index.toString().padStart(3, "0")}`,
          ),
        },
      ],
    ),
  ],
  negative: [
    rejected(
      "overlapping copies form one group",
      [
        [
          sourceA,
          { ...sourceB, origins: ["origin-one"] },
          { id: "copy", digest: first, origins: ["origin-two"], eligible: true },
        ],
      ],
      [{ sources: ["a", "b", "copy"], eligible: ["a", "b", "copy"] }],
    ),
    rejected(
      "ineligible bridge cannot restore independence",
      [[sourceA, sourceB, bridge]],
      [{ sources: ["a", "b", "bridge"], eligible: ["a", "b"] }],
    ),
    rejected(
      "equal bytes under different origins form one group",
      [[sourceA, { ...sourceB, digest: first }]],
      [{ sources: ["a", "b"], eligible: ["a", "b"] }],
    ),
    negative("duplicate source identities fail", [[sourceA, sourceA]], { name: "ZodError" }),
    negative("missing trusted origin fails", [[{ ...sourceA, origins: [] }]], { name: "ZodError" }),
    negative("invalid digest fails", [[{ ...sourceA, digest: "unverified" }]], {
      name: "ZodError",
    }),
    negative("missing eligibility fails", [[{ id: "a", digest: first, origins: ["one"] }]], {
      name: "ZodError",
    }),
    negative(
      "oversized graph fails before traversal",
      [
        Array.from({ length: EvidenceGroupLimit.Sources + 1 }, (_, index) => ({
          ...sourceA,
          id: `source-${index}`,
        })),
      ],
      { name: "ZodError" },
    ),
    negative("unknown authority field fails", [[{ ...sourceA, trusted: true }]], {
      name: "ZodError",
    }),
  ],
};
