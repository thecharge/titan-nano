import { expect, test } from "bun:test";
import { command, commandFixture } from "../../factories/commands.ts";

test.each(["First workspace", "Second workspace"])(
  "checks valid user configuration without connecting to PostgreSQL: %s",
  async (name) => {
    const fixture = commandFixture();
    const child = command("check-config", { ...fixture.environment, TITAN_WORKSPACE_NAME: name });
    expect(await child.exited).toBe(0);
    expect(await new Response(child.stdout).text()).toContain(
      "Database access has not been tested",
    );
  },
);

test.each(["0.0.0.0", "example.invalid"])(
  "refuses unsupported remote startup configuration: %s",
  async (host) => {
    const fixture = commandFixture();
    const child = command("check-config", { ...fixture.environment, TITAN_HOST: host });
    expect(await child.exited).toBe(1);
    expect(await new Response(child.stderr).text()).not.toContain("titan_fixture_only");
  },
);
