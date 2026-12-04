import { generateKeyPair } from "node:crypto";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { ReleaseSettings } from "@titan/constants";
import { packServer } from "../../tooling/scripts/pack.ts";
import { packageOutput } from "../../tooling/scripts/package-output.ts";
import { verifyServerArchive } from "../../tooling/scripts/release-archive.ts";
import { commandFixture, workspaceRoot } from "./commands.ts";

export async function archiveRefusalFixture(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-archive-fixture-"));
  try {
    const source = join(root, "package");
    await mkdir(source);
    const manifest = { ...ReleaseSettings.manifestContent };
    const record =
      mode === "scripts" ? { ...manifest, scripts: { postinstall: "exit 0" } } : manifest;
    await writeFile(join(source, "package.json"), JSON.stringify(record));
    await writeFile(
      join(source, "documentation.json"),
      JSON.stringify({
        version: 1,
        manifest: null,
        guides: [],
        images: mode === "documentation" ? { "private.png": "fixture" } : {},
      }),
    );
    await writeFile(join(source, "LICENSE"), "Archive fixture only.");
    await writeFile(join(source, "NOTICE"), "Archive notice fixture only.");
    await writeFile(join(source, "THIRD_PARTY_NOTICES"), "Third-party fixture only.");
    await writeFile(join(source, "main.js"), await archiveSource(mode));
    if (mode === "extra") await writeFile(join(source, "private-kb.json"), "fixture only");
    if (mode === "link") {
      await rm(join(source, "main.js"));
      await symlink("LICENSE", join(source, "main.js"));
    }
    const archive = join(root, "fixture.tgz");
    await packageOutput(["tar", "-czf", archive, "package"], root);
    if (mode === "concatenated") await appendArchiveFixture(root, archive);
    return await verifyServerArchive(archive, workspaceRoot);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function appendArchiveFixture(root: string, archive: string) {
  await writeFile(join(root, "private-kb.json"), "Concatenated fixture only.");
  const extra = join(root, "extra.tgz");
  await packageOutput(["tar", "-czf", extra, "private-kb.json"], root);
  await writeFile(archive, Buffer.concat([await readFile(archive), await readFile(extra)]));
}

async function archiveSource(mode: string) {
  if (mode === "large") return "x".repeat(ReleaseSettings.maximumBytes + 1);
  if (mode === "secret")
    return (
      await promisify(generateKeyPair)("ec", {
        namedCurve: "prime256v1",
        privateKeyEncoding: { type: "pkcs8", format: "pem" },
        publicKeyEncoding: { type: "spki", format: "pem" },
      })
    ).privateKey;
  return "console.log('Archive fixture only.');";
}

export async function packedServerFixture(values: Record<string, string>) {
  const root = await mkdtemp(join(tmpdir(), "titan-packed-server-"));
  try {
    await mkdir(join(root, "dist/server"), { recursive: true });
    await copyFile(join(workspaceRoot, "dist/server/main.js"), join(root, "dist/server/main.js"));
    await copyFile(join(workspaceRoot, "LICENSE"), join(root, "LICENSE"));
    await copyFile(join(workspaceRoot, "NOTICE"), join(root, "NOTICE"));
    await copyFile(join(workspaceRoot, "THIRD_PARTY_NOTICES"), join(root, "THIRD_PARTY_NOTICES"));
    await copyFile(join(workspaceRoot, ".secretlintrc.json"), join(root, ".secretlintrc.json"));
    await symlink(join(workspaceRoot, "node_modules"), join(root, "node_modules"));
    await writeFile(
      join(root, "private-kb.json"),
      "Never include this local fixture in an archive.",
    );
    const archive = await packServer(root);
    const listing = (await packageOutput(["tar", "-tzf", archive], root))
      .toString()
      .trim()
      .split("\n");
    await packageOutput(["tar", "-xzf", archive], root);
    const child = Bun.spawn([process.execPath, join(root, "package/main.js"), "check-config"], {
      cwd: root,
      env: { ...commandFixture().environment, ...values },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
      timeout: 5000,
    });
    const code = await child.exited;
    return {
      code,
      listing: listing.sort(),
      manifest: JSON.parse(await readFile(join(root, "package/package.json"), "utf8")),
      output: (await new Response(child.stdout).text()) + (await new Response(child.stderr).text()),
      leftovers: (await readdir(join(root, "dist/preview"))).filter((name) =>
        name.startsWith(".titan-preview-"),
      ),
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
