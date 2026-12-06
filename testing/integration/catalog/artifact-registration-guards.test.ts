import { expect, test } from "bun:test";
import { ErrorCode } from "@titan/constants";
import {
  artifactRegistrationAuthority,
  artifactRegistrationJourney,
  artifactRegistrationReplay,
  artifactRootLockHeld,
  concurrentArtifactRoots,
} from "../../factories/artifact-registration.ts";

test.each(["user", "project"])("keeps authorized registered roots available: %s", async (scope) => {
  await expect(artifactRegistrationJourney(scope, true)).resolves.toMatchObject({
    same: true,
    roots: 1,
    active: true,
    privateLocation: false,
  });
});
test.each(["reader", "missing-project"])(
  "checks current root approval grants: %s",
  async (mode) => {
    await expect(artifactRegistrationAuthority(mode)).resolves.toHaveProperty(
      "code",
      ErrorCode.denied,
    );
  },
);
test.each([
  { mode: "changed-key", code: ErrorCode.conflict },
  { mode: "revoked", code: ErrorCode.denied },
])("checks replay authority and identity: $mode", async ({ mode, code }) => {
  await expect(artifactRegistrationReplay(mode)).resolves.toMatchObject({ error: { code } });
});
test.each([
  { mode: "siblings", count: 2 },
  { mode: "prefix", count: 2 },
  { mode: "same", count: 1 },
  { mode: "nested", count: 1 },
])("checks serialized root admission: $mode", async ({ mode, count }) => {
  await expect(concurrentArtifactRoots(mode)).resolves.toEqual({ accepted: count, count });
});

test.each(["user", "project"])("holds the root lock during verification: %s", async (scope) => {
  expect(await artifactRootLockHeld(scope)).toBe(true);
});
