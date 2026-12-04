import { mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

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
