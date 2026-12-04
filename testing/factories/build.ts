import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { ReleaseSettings } from "@titan/constants";
import { DocumentationManifestSchema } from "@titan/types";
import { commandFixture, workspaceRoot } from "./commands.ts";

export const buildProbe = "titan_build_environment_probe_fixture_only_183ac56";

export async function buildFixture() {
  const child = Bun.spawn({
    cmd: [process.execPath, "run", "build"],
    cwd: workspaceRoot,
    env: { PATH: dirname(process.execPath), TITAN_DATABASE_URL: buildProbe },
    stdout: "pipe",
    stderr: "pipe",
    timeout: 10000,
    killSignal: "SIGTERM",
  });
  const exit = await child.exited;
  const artifact = Bun.file(new URL("../../dist/server/main.js", import.meta.url));
  if (exit !== 0 || artifact.size > ReleaseSettings.maximumBytes) {
    throw new Error("The local build failed or exceeded its test read limit.");
  }
  return { exit, artifact: await artifact.text() };
}

export function builtCommand(name: string, values: Record<string, string>) {
  const fixture = commandFixture();
  return Bun.spawn({
    cmd: [process.execPath, "dist/server/main.js", name],
    cwd: workspaceRoot,
    env: { ...fixture.environment, ...values },
    stdout: "pipe",
    stderr: "pipe",
    timeout: 5000,
    killSignal: "SIGTERM",
  });
}

export const builtConfigurationCases = [
  { name: "check-config", values: { TITAN_PORT: "7733" }, exit: 0 },
  { name: "check-config", values: { TITAN_WORKSPACE_NAME: "Built server fixture" }, exit: 0 },
  { name: "check-config", values: { TITAN_HOST: "0.0.0.0" }, exit: 1 },
  { name: "check-config", values: { TITAN_DATABASE_URL: "sqlite:private.db" }, exit: 1 },
  { name: "unsupported-command", values: {}, exit: 1 },
  { name: "check-config", values: { TITAN_DATABASE_URL: "" }, exit: 1 },
];

export async function stageBuildGuide(): Promise<void> {
  const manifest = DocumentationManifestSchema.parse(
    JSON.parse(
      await readFile(new URL("../../documentation/producers.json", import.meta.url), "utf8"),
    ),
  );
  const producer = manifest.producers.find((entry) => entry.id === "local-server-build");
  if (producer === undefined) throw new Error("The local build guide has no producer.");
  const root = new URL("../../", import.meta.url);
  const input = await readFile(new URL(producer.input, root), "utf8");
  const hash = createHash("sha256").update(input).digest("hex");
  const results = [
    "## Test results",
    "",
    "Producer: `local-server-build`.",
    "",
    "The scenario ran the root build command and read its server output.",
    "The output excluded the synthetic environment probe used during the build.",
    "No database, container, model, or external provider was used by this scenario.",
    "",
    `Runtime: Bun ${Bun.version}.`,
    "",
    `Input SHA-256: \`${hash}\`.`,
    "",
    "This output remains staged. The complete documentation gate has not passed.",
  ].join("\n");
  const destination = new URL(producer.stage, root);
  await mkdir(new URL("./", destination), { recursive: true });
  await writeFile(destination, input.replace("{{results}}", results));
}
