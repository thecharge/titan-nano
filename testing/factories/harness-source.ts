import { spyOn } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parentCommand } from "./local-command.ts";

export async function sourceHarness(client: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-harness-source-"));
  const project = join(root, "project");
  const profile = join(root, "profile");
  const input = join(root, "hook-input.json");
  await mkdir(project);
  await mkdir(profile);
  const stream = spyOn(Bun.stdin, "stream").mockImplementation(() => Bun.file(input).stream());
  try {
    const installed = await parentCommand([
      "entry",
      "client-install",
      client,
      "http://127.0.0.1:7734",
      project,
      profile,
    ]);
    const repeated = await parentCommand([
      "entry",
      "client-install",
      client,
      "http://127.0.0.1:7734",
      project,
      profile,
    ]);
    await writeFile(
      input,
      JSON.stringify({ hook_event_name: "PostToolUse", cwd: project, tool_name: "Bash" }),
    );
    const reminder = await parentCommand(["entry", "client-hook", project]);
    await writeFile(input, "");
    const emptyInput = await parentCommand(["entry", "client-hook", project]);
    await parentCommand(["entry", "client-mode", "off", project]);
    const silent = await parentCommand(["entry", "client-hook", project]);
    const mode = await parentCommand(["entry", "client-mode", "status", project]);
    return {
      installed,
      repeated,
      reminder,
      emptyInput,
      silent,
      mode,
      skill: await readFile(join(project, ".agents/skills/titan/SKILL.md"), "utf8"),
    };
  } finally {
    stream.mockRestore();
    await rm(root, { recursive: true, force: true });
  }
}

export async function sourceHarnessRefusal(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-harness-refusal-"));
  try {
    await writeFile(join(root, "file"), "private fixture");
    const profile =
      mode === "not-directory"
        ? join(root, "file/profile")
        : mode === "profile-file"
          ? join(root, "file")
          : join(root, "profile");
    if (mode === "profile-link") await symlink(root, profile);
    if (mode === "json-conflict") {
      await mkdir(profile);
      await writeFile(
        join(profile, ".claude.json"),
        JSON.stringify({ mcpServers: { titan: { url: "https://different.example/mcp" } } }),
      );
    }
    if (mode === "toml-conflict") {
      await mkdir(join(profile, ".codex"), { recursive: true });
      await writeFile(
        join(profile, ".codex/config.toml"),
        '[mcp_servers.titan]\nurl = "https://different.example/mcp"\n',
      );
    }
    if (mode === "unsafe-file") {
      await mkdir(join(profile, ".codex/config.toml"), { recursive: true });
    }
    if (mode === "malformed") {
      await mkdir(join(profile, ".codex"), { recursive: true });
      await writeFile(join(profile, ".codex/config.toml"), "[");
    }
    return await parentCommand([
      mode === "entry-newline"
        ? "unsafe\nentry.ts"
        : mode === "entry-quote"
          ? 'unsafe"entry.ts'
          : "entry",
      "client-install",
      mode === "json-conflict" ? "claude" : "codex",
      "http://127.0.0.1:7734",
      root,
      profile,
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
