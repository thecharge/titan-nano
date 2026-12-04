import { expect, test } from "bun:test";
import { stageGuide } from "../../factories/documentation.ts";
import { licenseCommand } from "../../factories/license-command.ts";

test.each(["script", "direct"])("explains license commands through %s", async (mode) => {
  const result = await licenseCommand(mode, ["--help"]);
  expect(result.code).toBe(0);
  expect(result.stdout).toContain("Writing notices does not approve their terms.");
  expect(result.stdout).toContain("bun run licenses:write");
  await stageGuide("dependency-licenses", [
    "The scenario checked both command entry points and their help text.",
    "Unknown command arguments were refused by separate negative cases.",
    "These command checks do not approve any dependency license or establish full legal compliance.",
  ]);
});
test.each([{ args: ["--unknown"] }, { args: ["--write", "--extra"] }])(
  "refuses unknown license command arguments: %j",
  async ({ args }) => {
    const result = await licenseCommand("direct", args);
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("Unknown arguments are refused.");
  },
);
