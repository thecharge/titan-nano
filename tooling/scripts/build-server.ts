import { lstat } from "node:fs/promises";
import { resolve } from "node:path";
import { GitHookArgument, HookCommand, HookFile, ServerRelease } from "@titan/constants";
import { ReleaseMessages } from "@titan/messages";
import { GitObjectSchema } from "@titan/types";
import { cleanGitEnvironment, commandOutput } from "./hook-process.ts";

async function buildVersion(root: string): Promise<string> {
  const marker = await lstat(resolve(root, ServerRelease.gitMarker)).catch(() => undefined);
  if (!marker) return ServerRelease.baseVersion;
  const options = { cwd: root, environment: await cleanGitEnvironment() };
  const revision = GitObjectSchema.parse(
    await commandOutput(
      [HookCommand.Git, ...GitHookArgument.Verify, GitHookArgument.Head],
      options,
    ),
  );
  const count = await commandOutput([HookCommand.Git, ...ServerRelease.revisionCount], options);
  if (!ServerRelease.countPattern.test(count)) throw new Error(ReleaseMessages.revision);
  const dirty = await commandOutput([HookCommand.Git, ...ServerRelease.workingChanges], options);
  const suffix = dirty ? ServerRelease.dirtySuffix : ServerRelease.cleanSuffix;
  return (
    ServerRelease.baseVersion +
    ServerRelease.separator +
    count +
    ServerRelease.revisionPrefix +
    revision +
    suffix
  );
}

const root = resolve(import.meta.dir, HookFile.RepositoryRoot);
const result = await Bun.build({
  entrypoints: [resolve(root, ServerRelease.source)],
  outdir: resolve(root, ServerRelease.output),
  target: ServerRelease.target,
  env: ServerRelease.bundleEnvironment,
  define: { [ServerRelease.define]: JSON.stringify(await buildVersion(root)) },
});
if (!result.success) throw new AggregateError(result.logs);
