import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { HookFile, LicensePolicy, ReleaseSettings } from "@titan/constants";
import { ReleaseMessages } from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import { ReleaseManifestSchema } from "@titan/types";
import { packageOutput } from "./package-output.ts";
import { buildPlugin } from "./plugin-files.ts";
import { packageDocumentation } from "./portable-documentation.ts";
import { verifyServerArchive } from "./release-archive.ts";

export async function packServer(root: string): Promise<string> {
  const bundle = await readFileBytes(
    resolve(root, ReleaseSettings.artifact),
    ReleaseSettings.maximumBytes,
  );
  const license = await readFileBytes(
    resolve(root, ReleaseSettings.license),
    ReleaseSettings.maximumListingBytes,
  );
  const output = resolve(root, ReleaseSettings.output);
  await mkdir(output, { recursive: true });
  const stage = await mkdtemp(join(output, ReleaseSettings.temporaryPrefix));
  try {
    await writeFile(join(stage, ReleaseSettings.bundle), bundle, { mode: HookFile.PrivateMode });
    await writeFile(join(stage, ReleaseSettings.license), license, { mode: HookFile.PrivateMode });
    await writeFile(
      join(stage, ReleaseSettings.manifest),
      JSON.stringify(ReleaseManifestSchema.parse(ReleaseSettings.manifestContent)),
      { mode: HookFile.PrivateMode },
    );
    const documentation = await packageDocumentation(root);
    await writeFile(join(stage, ReleaseSettings.documentation), documentation, {
      mode: HookFile.PrivateMode,
    });
    for (const name of [LicensePolicy.notice, LicensePolicy.notices])
      await writeFile(
        join(stage, name),
        await readFileBytes(resolve(root, name), LicensePolicy.totalBytes),
        { mode: HookFile.PrivateMode },
      );
    const archive = join(stage, ReleaseSettings.archive);
    await packageOutput([process.execPath, ...ReleaseSettings.pack, archive], stage);
    await verifyServerArchive(archive, root);
    const destination = join(output, ReleaseSettings.archive);
    await buildPlugin(root, documentation);
    await rename(archive, destination);
    return destination;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  if (process.argv.length !== 2) throw new Error(ReleaseMessages.arguments);
  const archive = await packServer(resolve(import.meta.dir, HookFile.RepositoryRoot));
  console.log(ReleaseMessages.preview, archive);
}
