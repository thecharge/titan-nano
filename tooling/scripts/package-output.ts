import { PackageOutputSettings, ProcessIo } from "@titan/constants";
import { PackageOutputMessage } from "@titan/messages";
import { readResponseBytes } from "@titan/streams";
import { type PackageOutputOptions, PackageOutputOptionsSchema } from "@titan/types";

export async function packageOutput(
  command: readonly string[],
  cwd: string,
  options: PackageOutputOptions = {},
): Promise<Buffer> {
  const limits = PackageOutputOptionsSchema.parse(options);
  const child = Bun.spawn([...command], {
    cwd,
    stdin: ProcessIo.Ignore,
    stdout: ProcessIo.Pipe,
    stderr: ProcessIo.Ignore,
  });
  let timedOut = false;
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
    child.kill(PackageOutputSettings.killSignal);
  }, limits.timeout_ms);
  try {
    const bytes = await readResponseBytes(
      new Response(child.stdout),
      limits.maximum_bytes,
      controller.signal,
    );
    const code = await child.exited;
    if (timedOut) throw new Error(PackageOutputMessage.timeout);
    if (code !== 0) throw new Error(PackageOutputMessage.failed);
    return Buffer.from(bytes);
  } catch (error) {
    if (timedOut) throw new Error(PackageOutputMessage.timeout);
    throw error;
  } finally {
    clearTimeout(timeout);
    if (child.exitCode === null) child.kill(PackageOutputSettings.killSignal);
    await child.exited;
  }
}
