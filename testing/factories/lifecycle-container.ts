import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureLifecycle } from "./lifecycle.ts";

export async function mockedBootstrap(engine: string, mode: string, capture = captureLifecycle) {
  const root = await mkdtemp(join(tmpdir(), "titan-engine-"));
  const bin = join(root, "bin");
  const state = join(root, "state");
  const log = join(root, "calls.jsonl");
  try {
    await mkdir(bin);
    const script = `#!${process.execPath}
const args = process.argv.slice(2);
await Bun.write(Bun.env.TITAN_ENGINE_LOG, (await Bun.file(Bun.env.TITAN_ENGINE_LOG).text().catch(() => "")) + JSON.stringify(args) + "\\n");
if (Bun.env.TITAN_ENGINE_MODE === "failure") process.exit(1);
if (args[0] === "container" && Bun.env.TITAN_ENGINE_MODE === "foreign") console.log("another-container");
if (args[0] === "exec" && Bun.env.TITAN_ENGINE_MODE === "not-ready") process.exit(1);
if (args[0] === "inspect") console.log(JSON.stringify({ "dev.titan.installation": "someone-else" }));
`;
    await writeFile(join(bin, engine), script);
    await chmod(join(bin, engine), 0o700);
    const environment = {
      PATH: `${bin}:${Bun.env.PATH}`,
      TITAN_DATABASE_URL: undefined,
      TITAN_CONTAINER_ENGINE: engine,
      TITAN_ENGINE_LOG: log,
      TITAN_ENGINE_MODE: mode,
    };
    if (mode === "mount-link" || mode === "env-link") {
      await capture(["apps/server/src/main.ts", "bootstrap", state], environment);
      const target = join(state, mode === "mount-link" ? "postgres" : "postgres.env");
      await rm(target, { recursive: true });
      await symlink(mode === "mount-link" ? root : log, target);
      await writeFile(log, "");
    }
    const result = await capture(["apps/server/src/main.ts", "bootstrap", state], environment);
    const calls: string[][] = (await readFile(log, "utf8"))
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    return {
      result,
      calls,
      settingsExist: await Bun.file(join(state, "settings.json")).exists(),
      state,
      log: await readFile(log, "utf8"),
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
