import { expect, test } from "bun:test";
import { Development, UnusedConfiguration, UnusedToolBindings } from "@titan/constants";
import { UnusedConfigurationSchema, UnusedToolBindingsSchema } from "@titan/types";
import { pendingScenarioCount } from "../../../tooling/scripts/check-scenarios.ts";
import { pendingMapsFixture } from "../../factories/delivery-policy.ts";

test.each([false, true])(
  "counts current and archived acceptance maps: archived=%s",
  async (archived) => {
    expect(await pendingMapsFixture(null, archived)).toBe(archived ? 3 : 2);
  },
);

test.each([Development.AcceptanceMap, Development.V2AcceptanceMap])(
  "rejects missing required acceptance maps: %s",
  async (missing) => {
    await expect(pendingMapsFixture(missing, false)).rejects.toBeInstanceOf(Error);
  },
);

test.each(["entry\tpending\n", "entry\tpending\nother\tpending\n"])(
  "counts each pending row: %s",
  (map) => {
    expect(pendingScenarioCount(map)).toBe(map.trim().split("\n").length);
  },
);

test.each(["entry\timplemented\n", "entry\tnot-pending\n"])(
  "does not label other status fields pending: %s",
  (map) => {
    expect(pendingScenarioCount(map)).toBe(0);
  },
);

test.each([UnusedConfiguration, structuredClone(UnusedConfiguration)])(
  "accepts required unused-code policy: %#",
  (configuration) => {
    expect(UnusedConfigurationSchema.safeParse(configuration).success).toBe(true);
  },
);

test.each([{ workspaces: {} }, { ...UnusedConfiguration, ignore: ["**/*"] }])(
  "rejects weakened unused-code policy: %#",
  (configuration) => {
    expect(UnusedConfigurationSchema.safeParse(configuration).success).toBe(false);
  },
);

test.each([{ bindings: UnusedToolBindings }, { bindings: structuredClone(UnusedToolBindings) }])(
  "checks actual tool bindings: %#",
  ({ bindings }) => {
    expect(UnusedToolBindingsSchema.safeParse(bindings).success).toBe(true);
  },
);

test.each([{ bindings: [] }, { bindings: [{ dependency: "secretlint", used: false }] }])(
  "rejects missing tool bindings: %#",
  ({ bindings }) => {
    expect(UnusedToolBindingsSchema.safeParse(bindings).success).toBe(false);
  },
);
