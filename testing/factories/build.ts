import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { ReleaseSettings } from "@titan/constants";
import { DocumentationManifestSchema, PortableDocumentationSchema } from "@titan/types";
import { packageDocumentation } from "../../tooling/scripts/portable-documentation.ts";
import { commandFixture, workspaceRoot } from "./commands.ts";
import { stageGuide } from "./documentation.ts";
import { portableDocumentationSource } from "./portable-documentation.ts";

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
  await stageGuide("local-server-build", [
    "The scenario ran the root build command and read its server output.",
    "The output excluded the synthetic environment probe used during the build.",
    "No database, container, model, or external provider was used by this scenario.",
  ]);
}

export async function packagedBuildGuide() {
  const root = await mkdtemp(join(tmpdir(), "titan-build-guide-"));
  try {
    await portableDocumentationSource(root);
    const manifest = DocumentationManifestSchema.parse(
      await Bun.file(join(workspaceRoot, "documentation/producers.json")).json(),
    );
    const entry = manifest.producers.find((producer) => producer.id === "local-server-build");
    if (!entry) throw new Error("The checked build guide is not registered.");
    for (const name of [entry.input, entry.stage, `${entry.stage}.receipt.json`])
      await copyFile(join(workspaceRoot, name), join(root, name));
    await writeFile(
      join(root, "documentation/producers.json"),
      JSON.stringify({ ...manifest, producers: [entry] }),
    );
    const archive = PortableDocumentationSchema.parse(
      JSON.parse((await packageDocumentation(root)).toString()),
    );
    return archive.guides.find((guide) => guide.id === entry.id);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
