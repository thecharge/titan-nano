import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { OwnedSource } from "@titan/constants";
import type { InventoryReadLimitsInput } from "@titan/types";
import { ownedSources } from "../../tooling/scripts/owned-sources.ts";
import { readWorkspaces } from "../../tooling/scripts/workspaces.ts";

export async function savedSourceInventory(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-source-inventory-"));
  try {
    await saveInventoryFile(
      root,
      "apps/server/main.ts",
      mode === "empty" ? "" : "export const value = '🙂';",
    );
    await saveInventoryFile(root, "packages/types/src/index.tsx", "export const value = 2;");
    await saveInventoryFile(root, "testing/unit/example.test.ts", "export const fixture = 3;");
    await saveInventoryFile(root, "tooling/scripts/check.ts", "export const fixture = 4;");
    await saveInventoryFile(root, "packages/types/node_modules/vendor/index.ts", "private");
    await saveInventoryFile(root, "apps/server/dist/main.ts", "private");
    await saveInventoryFile(root, "testing/coverage/main.ts", "private");
    await saveInventoryFile(root, "notes/private.ts", "private");
    await saveInventoryFile(root, "packages/types/README.md", "private");
    if (mode === "package-oversized")
      await saveInventoryFile(
        root,
        "packages/types/large.ts",
        Buffer.alloc(OwnedSource.MaximumSourceBytes + 1),
      );
    if (mode === "app-oversized")
      await saveInventoryFile(
        root,
        "apps/server/main.ts",
        Buffer.alloc(OwnedSource.MaximumSourceBytes + 2),
      );
    return (await Array.fromAsync(ownedSources(root))).sort(([left], [right]) =>
      left.localeCompare(right),
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function savedWorkspaceInventory(mode: string, limits: InventoryReadLimitsInput = {}) {
  const root = await mkdtemp(join(tmpdir(), "titan-workspace-inventory-"));
  try {
    const rootManifest = workspaceManifest(mode);
    await saveInventoryFile(
      root,
      "package.json",
      mode === "invalid-root" ? "{" : JSON.stringify(rootManifest),
    );
    await saveInventoryFile(
      root,
      "packages/first/package.json",
      mode === "invalid-child" ? "{" : JSON.stringify({ name: "@titan/first" }),
    );
    await saveInventoryFile(
      root,
      "packages/second/package.json",
      JSON.stringify({ name: "@titan/second" }),
    );
    await saveInventoryFile(root, "packages/first/node_modules/ignored/package.json", "private");
    return await readWorkspaces(root, limits);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function workspaceManifest(mode: string) {
  if (mode === "root") return { name: "titan-workspace" };
  if (mode === "empty") return { name: "titan-workspace", workspaces: {} };
  return {
    name: "titan-workspace",
    workspaces: {
      packages: mode === "duplicate" ? ["packages/*", "packages/*"] : ["packages/*"],
    },
  };
}

async function saveInventoryFile(
  root: string,
  path: string,
  content: string | Buffer,
): Promise<void> {
  const file = join(root, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}
