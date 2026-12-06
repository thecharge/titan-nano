import { expect, test } from "bun:test";
import { observedMountRoots } from "../../factories/artifact-mounts.ts";

test.each(["siblings", "prefix"])(
  "admits separate controlled mount observations: %s",
  async (mode) => {
    await expect(observedMountRoots(mode)).resolves.toBeNull();
  },
);
test.each(["nested", "reverse"])(
  "refuses overlapping controlled mount observations: %s",
  async (mode) => {
    await expect(observedMountRoots(mode)).resolves.toHaveProperty("code", "ARTIFACT_INVALID_ROOT");
  },
);
