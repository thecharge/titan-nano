import { mkdir, realpath } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { HookFile, ReleaseSettings } from "@titan/constants";
import { ReleaseMessages } from "@titan/messages";
import { atomicWrite } from "@titan/streams";
import { writePluginFiles } from "./plugin-files.ts";
import { readServerArchive } from "./release-archive.ts";

export async function installServerPreview(
  archive: string,
  destination: string,
  root: string,
): Promise<string> {
  const target = resolve(destination);
  const parent = dirname(target);
  if ((await realpath(parent)) !== parent) throw new Error(ReleaseMessages.installTarget);
  const contents = await readServerArchive(resolve(archive), root);
  await mkdir(target, { mode: ReleaseSettings.directoryMode });
  for (const name of ReleaseSettings.installOrder) {
    const bytes = contents.get(name);
    if (bytes === undefined) throw new Error(ReleaseMessages.invalid);
    await atomicWrite(join(target, name), bytes);
  }
  await writePluginFiles(target);
  return join(target, ReleaseSettings.bundle);
}

async function main(): Promise<void> {
  try {
    const [archive, destination] = process.argv.slice(2);
    if (process.argv.length !== 4 || !archive || !destination)
      throw new Error(ReleaseMessages.installArguments);
    const entry = await installServerPreview(
      archive,
      destination,
      resolve(import.meta.dir, HookFile.RepositoryRoot),
    );
    console.log(ReleaseMessages.installed, entry);
  } catch {
    console.error(ReleaseMessages.installFailed, ReleaseMessages.installArguments);
    process.exitCode = 1;
  }
}

if (import.meta.main) await main();
