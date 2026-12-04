import { readResponseBytes } from "@titan/streams";
import { workspaceRoot } from "./paths.ts";

export async function licenseCommand(mode: string, args: readonly string[]) {
  const command =
    mode === "script"
      ? [process.execPath, "run", "check:licenses"]
      : [process.execPath, "tooling/scripts/check-licenses.ts"];
  const child = Bun.spawn([...command, ...args], {
    cwd: workspaceRoot,
    stdout: "pipe",
    stderr: "pipe",
    timeout: 5000,
  });
  try {
    const output = readResponseBytes(new Response(child.stdout), 65536);
    const errors = readResponseBytes(new Response(child.stderr), 65536);
    const stdout = new TextDecoder().decode(await output);
    const stderr = new TextDecoder().decode(await errors);
    return { code: await child.exited, stdout, stderr };
  } finally {
    child.kill();
    await child.exited;
  }
}
