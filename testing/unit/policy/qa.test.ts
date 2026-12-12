import { expect, test } from "bun:test";
import {
  HookCheckCommands,
  HookMutationCommand,
  HookTestCommand,
  QaChecks,
} from "@titan/constants";
import { validQaPlan } from "../../../tooling/scripts/check-qa.ts";

const files = QaChecks.flatMap((row) => [...row.tests, ...row.fixtures].map((file) => `./${file}`));
const withRow = (change: Record<string, unknown>) =>
  QaChecks.map((row, index) => (index === 0 ? { ...row, ...change } : row));

test.each([{ plan: QaChecks }, { plan: [...QaChecks].reverse() }])(
  "accepts all declared quality layers: %#",
  ({ plan }) => {
    expect(validQaPlan(plan, HookCheckCommands, files)).toBe(true);
  },
);

test.each([{ plan: QaChecks.slice(1) }, { plan: [...QaChecks.slice(1), QaChecks[1]] }])(
  "rejects missing or repeated quality layers: %#",
  ({ plan }) => {
    expect(validQaPlan(plan, HookCheckCommands, files)).toBe(false);
  },
);

test.each([{ selected: [] }, { selected: [...new Set(files)].slice(1) }])(
  "rejects tests excluded from the full suite: %#",
  ({ selected }) => {
    expect(validQaPlan(QaChecks, HookCheckCommands, selected)).toBe(false);
  },
);

test.each([
  { commands: [] },
  { commands: HookCheckCommands.filter((command) => command !== HookTestCommand) },
  { commands: HookCheckCommands.filter((command) => command !== HookMutationCommand) },
  {
    commands: HookCheckCommands.filter(
      (command) => !command.some((part) => part === "check:structure"),
    ),
  },
])("rejects missing hook commands: %#", ({ commands }) => {
  expect(validQaPlan(QaChecks, commands, files)).toBe(false);
});

test.each([
  { change: { commands: [] } },
  { change: { commands: [["bun", "test", "testing/unit/missing.test.ts"]] } },
  { change: { commands: [["bun", "test"]] } },
  { change: { commands: [["echo", "done"]] } },
  { change: { fixtures: ["testing/unit/missing.test.ts"] } },
  { change: { tool: "" } },
  { change: { report: "" } },
])(
  "rejects a layer without a runnable command, tool, report or known fixture: %#",
  ({ change }) => {
    expect(validQaPlan(withRow(change), HookCheckCommands, files)).toBe(false);
  },
);

test("accepts a layer that runs its own tests", () => {
  const change = { commands: [["bun", "test", QaChecks[0].tests[0]]] };
  expect(validQaPlan(withRow(change), HookCheckCommands, files)).toBe(true);
});
