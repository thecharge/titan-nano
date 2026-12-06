import { expect, test } from "bun:test";
import { HookCheckCommands, HookTestCommand, QaChecks } from "@titan/constants";
import { validQaPlan } from "../../../tooling/scripts/check-qa.ts";

const files = QaChecks.flatMap((row) => row.tests.map((file) => `./${file}`));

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

test.each([{ selected: [] }, { selected: files.slice(1) }])(
  "rejects tests excluded from the full suite: %#",
  ({ selected }) => {
    expect(validQaPlan(QaChecks, HookCheckCommands, selected)).toBe(false);
  },
);

test.each([
  { commands: [] },
  { commands: HookCheckCommands.filter((command) => command !== HookTestCommand) },
  {
    commands: HookCheckCommands.filter(
      (command) => !command.some((part) => part === "check:structure"),
    ),
  },
])("rejects missing hook commands: %#", ({ commands }) => {
  expect(validQaPlan(QaChecks, commands, files)).toBe(false);
});
