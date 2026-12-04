import { beforeAll, expect, test } from "bun:test";
import {
  buildFixture,
  buildProbe,
  builtCommand,
  builtConfigurationCases,
  packagedBuildGuide,
  stageBuildGuide,
} from "../../factories/build.ts";

let build: Awaited<ReturnType<typeof buildFixture>>;

beforeAll(async () => {
  build = await buildFixture();
});

test("builds the server locally without embedding the fixture environment", async () => {
  expect(build.exit).toBe(0);
  expect(build.artifact).not.toContain(buildProbe);
  await stageBuildGuide();
  expect(await packagedBuildGuide()).toMatchObject({
    id: "local-server-build",
    receipt: { id: "local-server-build" },
  });
});

test.each(builtConfigurationCases)(
  "executes the built server command: $name $values",
  async ({ name, values, exit }) => {
    const child = builtCommand(name, values);
    expect(await child.exited).toBe(exit);
    expect(await new Response(child.stderr).text()).not.toContain("titan_fixture_only");
  },
);
