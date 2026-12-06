import { existsSync } from "node:fs";
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

if (process.argv.includes("--health")) {
  try {
    const response = await fetch("http://127.0.0.1:7733/about");
    process.exit(response.ok ? 0 : 1);
  } catch {
    process.exit(1);
  }
}

const configPath = process.env.TITAN_CONFIG_PATH ?? "/state/server.json";
const port = Number(process.env.TITAN_PORT ?? "7733");
const origin = process.env.TITAN_ORIGIN ?? `http://127.0.0.1:${port}`;
const databaseUrl = process.env.TITAN_DATABASE_URL;
const workspaceName = process.env.TITAN_WORKSPACE_NAME ?? "Titan v2 Workspace";

if (!databaseUrl) {
  console.error("TITAN_DATABASE_URL is required.");
  process.exit(1);
}

await mkdir(dirname(configPath), { recursive: true, mode: 0o700 });

let existing = null;
if (existsSync(configPath)) {
  try {
    existing = JSON.parse(await readFile(configPath, "utf8"));
  } catch {
    existing = null;
  }
}

const config = {
  databaseUrl,
  workspaceId: existing?.workspaceId ?? process.env.TITAN_WORKSPACE_ID ?? crypto.randomUUID(),
  identityId: existing?.identityId ?? process.env.TITAN_OWNER_ID ?? crypto.randomUUID(),
  workspaceName: existing?.workspaceName ?? workspaceName,
  host: "0.0.0.0",
  port: 7733,
  origin,
  connections: Number(process.env.TITAN_DATABASE_CONNECTIONS ?? "4"),
};

await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
await chmod(configPath, 0o600);

const child = Bun.spawn(["bun", "/app/main.js", "serve-config", configPath], {
  stdout: "inherit",
  stderr: "inherit",
  stdin: "inherit",
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => child.kill(signal));
}

process.exit(await child.exited);
