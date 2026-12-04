import { expect, test } from "bun:test";
import { containerCommand } from "../../factories/containers.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { fileServerJourney } from "../../factories/file-configuration.ts";

test.each(["docker", "podman"])("plans the documented container command: %s", async (engine) => {
  const child = containerCommand(engine);
  expect(await child.exited).toBe(0);
  const command = JSON.parse(await new Response(child.stdout).text());
  expect(command[0]).toBe(engine);
  expect(command[1]).toBe("run");
  expect(command).toContain("127.0.0.1:65439:5432");
  expect(command).not.toContain("--privileged");
  const started = await fileServerJourney(engine === "docker" ? "local" : "container");
  expect(started.result.status).toBe("ready");
  expect(started.exit).toBe(0);
  await stageGuide("local-container-commands", [
    `The scenario checked the dry-run command through the ${engine} selection.`,
    "A server started from a checked JSON file and answered About through MCP against PostgreSQL.",
    "No engine process or container was started by this scenario. Image execution and Mac and Windows qualification remain outside its evidence.",
  ]);
});

test.each(["untrusted-engine", "docker --privileged"])(
  "rejects an unchecked engine selection: %s",
  async (engine) => {
    const child = containerCommand(engine);
    expect(await child.exited).toBe(1);
    expect(await new Response(child.stdout).text()).toBe("");
  },
);
