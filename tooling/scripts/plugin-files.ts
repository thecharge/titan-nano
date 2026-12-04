import { mkdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { LicensePolicy, Lifecycle, PluginLayout, ReleaseSettings } from "@titan/constants";
import {
  PluginManifest,
  PluginMcp,
  pluginCommand,
  pluginLoader,
  sourcePluginLoader,
} from "@titan/messages";
import { atomicWrite, readFileBytes } from "@titan/streams";

export async function writePluginFiles(target: string, source = false): Promise<void> {
  await mkdir(join(target, dirname(PluginLayout.manifest)), {
    recursive: true,
    mode: Lifecycle.directoryMode,
  });
  await mkdir(join(target, PluginLayout.commandsFolder), {
    recursive: true,
    mode: Lifecycle.directoryMode,
  });
  await atomicWrite(
    join(target, PluginLayout.manifest),
    JSON.stringify(PluginManifest, null, Lifecycle.jsonIndent) + Lifecycle.newline,
  );
  await atomicWrite(
    join(target, PluginLayout.mcp),
    JSON.stringify(PluginMcp, null, Lifecycle.jsonIndent) + Lifecycle.newline,
  );
  await atomicWrite(join(target, PluginLayout.loader), source ? sourcePluginLoader : pluginLoader);
  for (const command of PluginLayout.commands)
    await atomicWrite(
      join(target, PluginLayout.commandsFolder, command + PluginLayout.extension),
      pluginCommand(command),
    );
}
export async function buildPlugin(root: string, documentation: Buffer): Promise<string> {
  const target = resolve(root, PluginLayout.output);
  await mkdir(target, { recursive: true, mode: Lifecycle.directoryMode });
  await atomicWrite(
    join(target, ReleaseSettings.bundle),
    await readFileBytes(resolve(root, ReleaseSettings.artifact), ReleaseSettings.maximumBytes),
  );
  await atomicWrite(
    join(target, ReleaseSettings.license),
    await readFileBytes(
      resolve(root, ReleaseSettings.license),
      ReleaseSettings.maximumListingBytes,
    ),
  );
  for (const name of [LicensePolicy.notice, LicensePolicy.notices])
    await atomicWrite(
      join(target, name),
      await readFileBytes(resolve(root, name), LicensePolicy.totalBytes),
    );
  await atomicWrite(join(target, ReleaseSettings.documentation), documentation);
  await writePluginFiles(target);
  return target;
}
