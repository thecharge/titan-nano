import { createHash } from "node:crypto";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  utimes,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installServerPreview } from "../../tooling/scripts/bootstrap-install.ts";
import { packServer } from "../../tooling/scripts/pack.ts";
import { packageDocumentation } from "../../tooling/scripts/portable-documentation.ts";
import { commandFixture, workspaceRoot } from "./commands.ts";
import {
  closeFixtureResources,
  removeFixtureWorkspace,
  stopFixtureProcess,
} from "./fixture-cleanup.ts";

const image = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a+V0AAAAASUVORK5CYII=",
  "base64",
);
function hash(value: Uint8Array) {
  return createHash("sha256").update(value).digest("hex");
}
export async function portableDocumentationSource(root: string) {
  await mkdir(join(root, "dist/server"), { recursive: true });
  await copyFile(join(workspaceRoot, "dist/server/main.js"), join(root, "dist/server/main.js"));
  await copyFile(join(workspaceRoot, "LICENSE"), join(root, "LICENSE"));
  await copyFile(join(workspaceRoot, "NOTICE"), join(root, "NOTICE"));
  await copyFile(join(workspaceRoot, "THIRD_PARTY_NOTICES"), join(root, "THIRD_PARTY_NOTICES"));
  await copyFile(join(workspaceRoot, ".secretlintrc.json"), join(root, ".secretlintrc.json"));
  await symlink(join(workspaceRoot, "node_modules"), join(root, "node_modules"));
  await portableDocumentationInputs(root);
}
export async function portableDocumentationInputs(root: string) {
  await mkdir(join(root, "documentation/inputs"), { recursive: true });
  await mkdir(join(root, ".titan-delivery/documentation-stage"), { recursive: true });
  const input =
    '# Installed guide fixture\n\nRead this guide without the source repository.\n\n```shell\ncurl "http://127.0.0.1:7733/about"\n```\n\n![Example](/dashboard-images/dashboard-skill.png)\n\n{{results}}\n';
  const output = input.replace(
    "{{results}}",
    "## Test results\n\nFixture results only. No release approval.\n",
  );
  await writeFile(join(root, "documentation/inputs/guide.md"), input);
  await writeFile(join(root, ".titan-delivery/documentation-stage/guide.md"), output);
  await writeFile(join(root, ".titan-delivery/documentation-stage/dashboard-skill.png"), image);
  await writeFile(
    join(root, ".titan-delivery/documentation-stage/guide.md.receipt.json"),
    JSON.stringify({
      id: "dashboard-catalog",
      inputSha256: hash(Buffer.from(input)),
      outputSha256: hash(Buffer.from(output)),
      images: { "dashboard-skill.png": hash(image) },
    }),
  );
  await writeFile(
    join(root, "documentation/producers.json"),
    JSON.stringify({
      version: 1,
      producers: [
        {
          id: "dashboard-catalog",
          input: "documentation/inputs/guide.md",
          stage: ".titan-delivery/documentation-stage/guide.md",
          scenario: "testing/e2e/server/portable-docs.test.ts",
          promotion: "blocked-until-complete-documentation-gate",
        },
      ],
    }),
  );
}
async function change(install: string, mode: string) {
  const file = join(install, "documentation.json");
  const payload = JSON.parse(await readFile(file, "utf8"));
  if (mode === "input") payload.guides[0].input = "Changed source";
  if (mode === "output") payload.guides[0].output = "Changed output";
  if (mode === "image-missing") delete payload.images["dashboard-skill.png"];
  if (mode === "image")
    payload.images["dashboard-skill.png"] = Buffer.from("Changed image").toString("base64");
  await writeFile(file, JSON.stringify(payload));
}
async function response(url: URL) {
  const page = await fetch(new URL("/dashboard?view=docs&doc=dashboard-catalog", url));
  const text = await page.text();
  const picture = await fetch(new URL("/dashboard-images/dashboard-skill.png", url));
  return {
    status: page.status,
    guide: text.includes("Installed guide fixture"),
    results: text.includes("Fixture results only"),
    highlight: text.includes("hljs"),
    imageStatus: picture.status,
    imageMatches: hash(new Uint8Array(await picture.arrayBuffer())) === hash(image),
  };
}
export async function portableGuideJourney(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-portable-docs-"));
  let child: ReturnType<typeof Bun.spawn> | undefined;
  const fixture = commandFixture();
  try {
    await portableDocumentationSource(root);
    const archive = await packServer(root);
    const installed = join(root, "installed");
    const installedEntry = await installServerPreview(archive, installed, root);
    const install = mode.startsWith("plugin") ? join(root, "dist/plugin") : installed;
    const entry = mode.startsWith("plugin") ? join(install, "main.js") : installedEntry;
    await change(install, mode);
    await rm(join(root, "documentation"), { recursive: true });
    await rm(join(root, ".titan-delivery"), { recursive: true });
    const cwd = join(root, "empty-working-folder");
    await mkdir(cwd);
    const running = Bun.spawn([process.execPath, entry, "serve"], {
      cwd,
      env: fixture.environment,
      stdout: "pipe",
      stderr: "inherit",
      timeout: 15000,
    });
    child = running;
    const reader = running.stdout.getReader();
    const ready = await reader.read();
    reader.releaseLock();
    if (ready.done || !new TextDecoder().decode(ready.value).includes("Titan is listening"))
      throw new Error("The installed documentation server did not start.");
    const url = new URL(`http://127.0.0.1:${fixture.environment.TITAN_PORT}`);
    if (mode.startsWith("recover")) return await recoverGuide(install, mode, url);
    return await response(url);
  } finally {
    await closeFixtureResources([
      () => stopFixtureProcess(child),
      () => removeFixtureWorkspace(fixture.identity.workspaceId),
      () => rm(root, { recursive: true, force: true }),
    ]);
  }
}

async function recoverGuide(install: string, mode: string, url: URL) {
  const file = join(install, "documentation.json");
  const original = await readFile(file, "utf8");
  const invalid =
    mode === "recover-json"
      ? `${original.slice(0, -1)}]`
      : original.replace('"version":1', '"version":9');
  const timestamp = new Date("2026-01-01T00:00:00.000Z");
  await writeFile(file, invalid);
  await utimes(file, timestamp, timestamp);
  const failed = await fetch(new URL("/dashboard?view=docs&doc=dashboard-catalog", url));
  await failed.arrayBuffer();
  await writeFile(file, original);
  await utimes(file, timestamp, timestamp);
  return { firstStatus: failed.status, ...(await response(url)) };
}

export async function portableBoundary(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-portable-boundary-"));
  try {
    const project = join(root, "project");
    await mkdir(project);
    await portableDocumentationSource(project);
    let target = project;
    if (mode.startsWith("root")) {
      target = join(root, "project-alias");
      await symlink(project, target, "dir");
    } else {
      const privateInput = join(root, "private-note.md");
      await writeFile(privateInput, "Private local note fixture. Never include these bytes.");
      if (mode === "file") {
        await rm(join(project, "documentation/inputs/guide.md"));
        await symlink(privateInput, join(project, "documentation/inputs/guide.md"));
      } else {
        await rm(join(project, "documentation/inputs"), { recursive: true });
        await mkdir(join(root, "private-inputs"));
        await writeFile(
          join(root, "private-inputs/guide.md"),
          "Private local note fixture. Never include these bytes.",
        );
        await symlink(join(root, "private-inputs"), join(project, "documentation/inputs"), "dir");
      }
    }
    const bytes = await packageDocumentation(target);
    const result = JSON.parse(bytes.toString());
    return {
      guides: result.guides.length,
      privateBytes: bytes.toString().includes("Private local note fixture"),
      images: Object.keys(result.images).length,
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function preparedPreviewArchive() {
  const root = await mkdtemp(join(tmpdir(), "titan-complete-preview-"));
  try {
    await portableDocumentationSource(root);
    return { root, archive: await packServer(root) };
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}

export async function removePreviewArchive(root: string | undefined) {
  if (root) await rm(root, { recursive: true, force: true });
}
