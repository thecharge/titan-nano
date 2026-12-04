import { expect, test } from "bun:test";
import {
  HookCheckCommands,
  HookDocumentationCheckCommands,
  ReadmeHydration,
} from "@titan/constants";
import {
  readmeHookAccepted,
  readmeHookCases,
  readmeHydrationFixture,
} from "../../factories/readme-hydration.ts";

test.each(readmeHookCases)(
  "requires checked README hydration in the hook: $mutation",
  async ({ mutation, accepted }) => {
    expect(await readmeHookAccepted(mutation)).toBe(accepted);
  },
);

test.each([{ commands: HookCheckCommands }, { commands: HookDocumentationCheckCommands }])(
  "checks README scenarios in commit scope: %#",
  ({ commands }) => {
    expect(commands).toContainEqual(ReadmeHydration.check);
  },
);

test.each([false, true])("refreshes checked pages with repeat=%s", async (repeated) => {
  const result = await readmeHydrationFixture("pass", repeated);
  expect(result.code).toBe(0);
  expect(result.root).toBe("# Product page\n");
  expect(result.package).toBe("After\n");
  expect(result.calls).toContainEqual([...ReadmeHydration.check]);
});
test.each(["fail", "throw", "unstaged"])("keeps previous pages after %s", async (outcome) => {
  const result = await readmeHydrationFixture(outcome, false);
  expect(result.code).toBe(1);
  expect(result.root).toBe("Before\n");
  expect(result.package).toBe("Before\n");
});
