import { lstat, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installServerPreview } from "../../tooling/scripts/bootstrap-install.ts";
import { packageOutput } from "../../tooling/scripts/package-output.ts";
import { workspaceRoot } from "./commands.ts";

export async function installedPreviewFixture(archive: string, client: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-install-fixture-"));
  try {
    const destination = join(root, "installation");
    await packageOutput(
      [
        process.execPath,
        join(workspaceRoot, "tooling/scripts/bootstrap-install.ts"),
        archive,
        destination,
      ],
      workspaceRoot,
    );
    const output = await packageOutput(
      [
        process.execPath,
        join(destination, "main.js"),
        "client-config",
        client,
        "http://127.0.0.1:7733",
      ],
      root,
    );
    return {
      setup: JSON.parse(output.toString()),
      files: (await readdir(destination)).sort(),
      mode: (await lstat(destination)).mode & 0o777,
      bundleMode: (await lstat(join(destination, "main.js"))).mode & 0o777,
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function refusedInstallationFixture(archive: string, mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-install-refusal-"));
  try {
    const destination = join(root, "installation");
    const owned = join(root, "owned");
    await mkdir(owned);
    await writeFile(join(owned, "marker"), "Retain unrelated data.");
    let target = destination;
    let source = archive;
    if (mode === "existing") await mkdir(destination);
    if (mode === "link") await symlink(owned, destination);
    if (mode === "parent") {
      await symlink(owned, destination);
      target = join(destination, "child");
    }
    if (mode === "archive") {
      source = join(root, "invalid.tgz");
      await writeFile(source, "This is not a server archive.");
    }
    const before = (await readdir(root)).sort();
    const refused = await installServerPreview(source, target, workspaceRoot).then(
      () => false,
      () => true,
    );
    return {
      refused,
      before,
      after: (await readdir(root)).sort(),
      marker: await readFile(join(owned, "marker"), "utf8"),
      owned: await readdir(owned),
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
