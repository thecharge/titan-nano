import { expect, test } from "bun:test";
import { ArtifactStorageCode, ErrorCode } from "@titan/constants";
import {
  artifactForeignRoots,
  artifactRegistrationAuthority,
  artifactRegistrationBoundary,
  artifactRegistrationJourney,
  artifactRegistrationReplay,
  artifactRootCapacity,
  concurrentArtifactRoots,
} from "../../factories/artifact-registration.ts";

test.each([
  { scope: "user", reopen: false },
  { scope: "user", reopen: true },
  { scope: "project", reopen: false },
  { scope: "project", reopen: true },
])("registers and rechecks an approved folder: $scope $reopen", async ({ scope, reopen }) => {
  await expect(artifactRegistrationJourney(scope, reopen)).resolves.toEqual({
    same: true,
    roots: 1,
    active: true,
    scope,
    privateLocation: false,
    retained: "retained",
  });
});
test.each(["siblings", "prefix"])("registers independent folders: %s", async (mode) => {
  await expect(artifactRegistrationBoundary(mode)).resolves.toEqual({ failure: null, count: 2 });
});
test.each(["same", "nested", "parent", "linked", "changed", "missing"])(
  "refuses unsafe registered folder boundaries: %s",
  async (mode) => {
    const result = await artifactRegistrationBoundary(mode);
    expect(result.failure).toHaveProperty("code", ArtifactStorageCode.InvalidRoot);
    expect(result.count).toBe(1);
    expect(String(result.failure)).not.toContain("titan-root-");
  },
);
test.each([
  "editor",
  "reader",
  "revoked",
  "foreign-owner",
  "missing-project",
  "reader-project",
  "archived-project",
])("checks current root approval authority: %s", async (mode) => {
  await expect(artifactRegistrationAuthority(mode)).resolves.toHaveProperty(
    "code",
    ErrorCode.denied,
  );
});
test.each([
  { mode: "changed-key", code: ErrorCode.conflict },
  { mode: "revoked", code: ErrorCode.denied },
])(
  "refuses root request replay after authority or inputs change: $mode",
  async ({ mode, code }) => {
    await expect(artifactRegistrationReplay(mode)).resolves.toMatchObject({
      error: { code },
      original: true,
    });
  },
);
test.each(["replay-changed", "replay-identity"])(
  "refuses a replay after the registered folder is replaced: %#",
  async (mode) => {
    const result = await artifactRegistrationBoundary(mode);
    expect(result.failure).toHaveProperty("code", ErrorCode.conflict);
    expect(result.count).toBe(1);
  },
);
test.each([
  { mode: "siblings", count: 2 },
  { mode: "prefix", count: 2 },
  { mode: "same", count: 1 },
  { mode: "nested", count: 1 },
])("serializes root approval across database connections: $mode %#", async ({ mode, count }) => {
  await expect(concurrentArtifactRoots(mode)).resolves.toEqual({ accepted: count, count });
});

test.each([254, 255])("admits bounded root counts with a controlled checker: %s", async (count) => {
  await expect(artifactRootCapacity(count)).resolves.toEqual({ result: null, checked: 1 });
});
test.each([256, 257])("refuses root capacity before filesystem access: %s", async (count) => {
  await expect(artifactRootCapacity(count)).resolves.toMatchObject({
    result: { code: ErrorCode.conflict },
    checked: 0,
  });
});
test.each(["siblings", "prefix"])(
  "keeps another workspace's root list private: %s",
  async (mode) => {
    await expect(artifactForeignRoots(mode)).resolves.toEqual({ error: null, visible: 1 });
  },
);
test.each(["nested", "same"])(
  "refuses backing overlap across workspace boundaries: %s",
  async (mode) => {
    await expect(artifactForeignRoots(mode)).resolves.toMatchObject({
      error: { code: ArtifactStorageCode.InvalidRoot },
      visible: 0,
    });
  },
);
