import { constants } from "node:fs";
import { mkdir, mkdtemp, open, readFile, rename, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ArtifactStorageSettings } from "@titan/constants";
import { openArtifactDirectory } from "@titan/storage";

export async function anchoredArtifactDirectory(replace: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-root-"));
  const selected = join(root, "selected");
  const outside = join(root, "outside");
  const moved = join(root, "original");
  await mkdir(selected);
  await mkdir(outside);
  await writeFile(join(outside, "file"), Buffer.from("private"));
  const directory = await openArtifactDirectory(selected);
  try {
    if (replace) {
      await rename(selected, moved);
      await symlink(outside, selected);
    }
    const file = await open(
      `${ArtifactStorageSettings.descriptorPrefix}${directory.fd}/file`,
      constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY | constants.O_NOFOLLOW,
      0o600,
    );
    await file.close();
    return {
      saved: await readFile(join(replace ? moved : selected, "file")),
      outside: await readFile(join(outside, "file")),
    };
  } finally {
    await directory.close();
    await rm(root, { recursive: true, force: true });
  }
}

export async function rejectedArtifactDirectory(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-root-refusal-"));
  const outside = join(root, "outside");
  await mkdir(outside);
  await mkdir(join(outside, "child"));
  const link = join(root, "link");
  await symlink(outside, link);
  await writeFile(join(root, "file"), Buffer.from("private"));
  const paths = {
    link,
    parent: join(link, "child"),
    file: join(root, "file"),
    missing: join(root, "missing"),
  };
  try {
    const path = Reflect.get(paths, mode);
    const directory = await openArtifactDirectory(path);
    await directory.close();
    throw new Error("An unsafe artifact directory was accepted.");
  } catch (error) {
    return { error, privateBytes: await readFile(join(root, "file")) };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
