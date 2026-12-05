import { afterAll, beforeAll, expect, test } from "bun:test";
import { buildFixture } from "../../factories/build.ts";
import { stageGuide } from "../../factories/documentation.ts";
import {
  installedPreviewFixture,
  refusedInstallationFixture,
} from "../../factories/installation.ts";
import {
  preparedPreviewArchive,
  removePreviewArchive,
} from "../../factories/portable-documentation.ts";

let archive: string;
let root: string | undefined;

beforeAll(async () => {
  await buildFixture();
  const prepared = await preparedPreviewArchive();
  root = prepared.root;
  archive = prepared.archive;
});
afterAll(async () => {
  await removePreviewArchive(root);
});

test.each(["codex", "claude", "antigravity"])(
  "installs the bundled server and prints native %s setup",
  async (client) => {
    const result = await installedPreviewFixture(archive, client);
    expect(result.files).toEqual([
      ".claude-plugin",
      ".mcp.json",
      "LICENSE",
      "NOTICE",
      "THIRD_PARTY_NOTICES",
      "commands",
      "documentation.json",
      "main.js",
      "main.ts",
      "package.json",
    ]);
    expect(result.mode).toBe(0o700);
    expect(result.bundleMode).toBe(0o600);
    expect(result.setup).toMatchObject({ client, url: "http://127.0.0.1:7733/mcp" });
    await stageGuide("single-server-installation", [
      "The scenario installed the checked archive into a new private directory.",
      "The installed bundle printed native client settings without connecting to a database or model.",
      "The destination included the single server bundle and local plugin start, setup, about, and doctor commands.",
      "This is local preview evidence. Complete container installation and upgrade acceptance remain open.",
    ]);
  },
);

test.each(["existing", "link", "parent", "archive"])(
  "refuses unsafe installation input without changing unrelated files: %s",
  async (mode) => {
    const result = await refusedInstallationFixture(archive, mode);
    expect(result.refused).toBe(true);
    expect(result.after).toEqual(result.before);
    expect(result.marker).toBe("Retain unrelated data.");
    expect(result.owned).toEqual(["marker"]);
  },
);
