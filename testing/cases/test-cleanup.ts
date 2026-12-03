import { TestCleanup, TestCleanupKind } from "@titan/constants";
import { TestCleanupMessage } from "@titan/messages";
import { negative, positive, rejected } from "@titan/test-factories";

const image = { kind: TestCleanupKind.Image, id: "localhost/titan/offline-tests:fixture" };
const cache = { kind: TestCleanupKind.Cache, id: "coverage" };
export const testCleanupOwnerCases = {
  positive: [
    positive("explicit test labels admit resources", [{ [TestCleanup.Label]: "true" }], true),
    positive(
      "dated comparison labels admit old fixtures",
      [{ [TestCleanup.ProjectLabel]: "titan-v2-compare-20261203" }],
      true,
    ),
  ],
  negative: [
    rejected("unlabelled resources stay untouched", [null], false),
    rejected(
      "production projects stay untouched",
      [{ [TestCleanup.ProjectLabel]: "titan-production" }],
      false,
    ),
    rejected(
      "name prefix alone grants no ownership",
      [{ [TestCleanup.ProjectLabel]: "titan-v2-compare-production" }],
      false,
    ),
    rejected("disabled test label grants no ownership", [{ [TestCleanup.Label]: "false" }], false),
  ],
};
export const testCleanupTargetCases = {
  positive: [
    positive("only test image namespace is admitted", [image], image),
    positive("listed cache directory is admitted", [cache], cache),
  ],
  negative: [
    negative(
      "user knowledge is never a cache",
      [{ kind: TestCleanupKind.Cache, id: ".titan/knowledge" }],
      { message: TestCleanupMessage.Invalid },
    ),
    negative(
      "parent traversal is never a cache",
      [{ kind: TestCleanupKind.Cache, id: "../coverage" }],
      { message: TestCleanupMessage.Invalid },
    ),
    negative("unrelated images are refused", [{ kind: TestCleanupKind.Image, id: "postgres:17" }], {
      message: TestCleanupMessage.Invalid,
    }),
    negative(
      "container options cannot become ids",
      [{ kind: TestCleanupKind.Container, id: "--all" }],
      { message: TestCleanupMessage.Invalid },
    ),
    negative(
      "volume options cannot become names",
      [{ kind: TestCleanupKind.Volume, id: "--all" }],
      { message: TestCleanupMessage.Invalid },
    ),
  ],
};
