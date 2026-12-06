import { spyOn } from "bun:test";
import * as filesystem from "node:fs/promises";
import { link, mkdir, mkdtemp, rename, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileBytes } from "@titan/streams";

export async function fileFixture() {
  const root = await mkdtemp(join(tmpdir(), "titan-v2-file-check-"));
  const file = join(root, "source.ts");
  await writeFile(file, "abcd");
  const link = join(root, "linked.ts");
  await symlink(file, link);
  return { root, file, link };
}

export async function removeFileFixture(root: string): Promise<void> {
  await rm(root, { recursive: true, force: true });
}

export async function changedFileRead(mode: string): Promise<string> {
  const fixture = await fileFixture();
  const replacement = join(fixture.root, "replacement");
  const original = filesystem.open;
  let intercepted = false;
  const probe = spyOn(filesystem, "open").mockImplementation(async (path, flags, permissions) => {
    if (path === fixture.file && !intercepted) {
      intercepted = true;
      if (mode === "directory") await rm(fixture.file);
      if (mode !== "unchanged") await rename(replacement, fixture.file);
    }
    return original(path, flags, permissions);
  });
  try {
    if (mode === "same-inode") await link(fixture.file, replacement);
    if (mode === "changed-file") await writeFile(replacement, "private replacement");
    if (mode === "directory") await mkdir(replacement);
    return (await readFileBytes(fixture.file, 32)).toString();
  } finally {
    probe.mockRestore();
    await removeFileFixture(fixture.root);
  }
}
