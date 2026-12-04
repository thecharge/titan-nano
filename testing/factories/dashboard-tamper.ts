import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serveLocal } from "@titan/server";
import { workspaceRoot } from "./paths.ts";
import type { serverFixture } from "./server.ts";

export async function tamperedDocumentation(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  part: string,
) {
  const directory = await mkdtemp(join(tmpdir(), "titan-document-tamper-"));
  const original = Bun.env.TITAN_DOCUMENTATION_ROOT;
  try {
    const source = join(workspaceRoot, ".titan-delivery/documentation-stage");
    await mkdir(directory, { recursive: true });
    for (const name of ["dashboard.md", "dashboard.md.receipt.json", "dashboard-skill.png"])
      await writeFile(join(directory, name), await readFile(join(source, name)));
    if (part === "output") await writeFile(join(directory, "dashboard.md"), "# Forged success");
    else {
      const receipt = JSON.parse(
        await readFile(join(directory, "dashboard.md.receipt.json"), "utf8"),
      );
      receipt.inputSha256 = "0".repeat(64);
      await writeFile(join(directory, "dashboard.md.receipt.json"), JSON.stringify(receipt));
    }
    Bun.env.TITAN_DOCUMENTATION_ROOT = directory;
    const server = serveLocal(fixture.catalog, fixture.identity, fixture.telemetry);
    try {
      return {
        body: await (await fetch(new URL("/dashboard?view=docs", server.url))).text(),
        imageStatus: (await fetch(new URL("/dashboard-images/dashboard-skill.png", server.url)))
          .status,
      };
    } finally {
      await server.stop(true);
    }
  } finally {
    if (original === undefined) delete Bun.env.TITAN_DOCUMENTATION_ROOT;
    else Bun.env.TITAN_DOCUMENTATION_ROOT = original;
    await rm(directory, { recursive: true, force: true });
  }
}
