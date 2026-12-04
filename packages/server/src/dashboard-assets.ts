import { promisify } from "node:util";
import { gzip } from "node:zlib";
import { DashboardBuild } from "@titan/constants";
import { DashboardMessages } from "@titan/messages";
import { readResponseBytes } from "@titan/streams";
export async function dashboardBrowserSource(): Promise<string> {
  const child = Bun.spawn(
    [
      process.execPath,
      DashboardBuild.command,
      new URL(DashboardBuild.entry, import.meta.url).pathname,
      DashboardBuild.target,
      DashboardBuild.format,
      DashboardBuild.env,
      DashboardBuild.minify,
    ],
    {
      stdout: DashboardBuild.pipe,
      stderr: DashboardBuild.inherit,
      timeout: DashboardBuild.timeout,
    },
  );
  try {
    const output = await readResponseBytes(new Response(child.stdout), DashboardBuild.limit);
    if ((await child.exited) !== 0) throw new Error(DashboardMessages.denied);
    return (await promisify(gzip)(output)).toString(DashboardBuild.encoding);
  } finally {
    child.kill();
  }
}
