import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { portableDocumentationInputs } from "./portable-documentation.ts";
import { serverFixture } from "./server.ts";

export async function workspaceDocumentation(mode: string) {
  const fixture = await serverFixture();
  const temporary = await mkdtemp(join(tmpdir(), "titan-workspace-docs-"));
  const cwd = process.cwd();
  const previous = Bun.env.TITAN_DOCUMENTATION_ROOT;
  try {
    await portableDocumentationInputs(temporary);
    const root = join(temporary, ".titan-delivery/documentation-stage");
    await changeWorkspaceDocumentation(temporary, root, mode);
    if (mode === "linked-root") await symlink(root, join(temporary, "alias"), "dir");
    Bun.env.TITAN_DOCUMENTATION_ROOT = mode === "linked-root" ? join(temporary, "alias") : root;
    process.chdir(temporary);
    const path =
      mode === "default" ? "/dashboard?view=docs" : "/dashboard?view=docs&doc=dashboard-catalog";
    const page = await fixture.server.fetch(new Request(new URL(path, fixture.server.url)));
    const text = await page.text();
    const name =
      mode === "unknown-image"
        ? "private-file.png"
        : mode === "unknown-extension"
          ? "dashboard-skill.svg"
          : "dashboard-skill.png";
    const image = await fixture.server.fetch(
      new Request(new URL(`/dashboard-images/${name}`, fixture.server.url)),
    );
    const bytes = Buffer.from(await image.arrayBuffer());
    return {
      status: page.status,
      guide: text.includes("Installed guide fixture"),
      results: text.includes("Fixture results only"),
      image: image.status,
      png: bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
    };
  } finally {
    process.chdir(cwd);
    if (previous === undefined) delete Bun.env.TITAN_DOCUMENTATION_ROOT;
    else Bun.env.TITAN_DOCUMENTATION_ROOT = previous;
    await fixture.close();
    await rm(temporary, { recursive: true, force: true });
  }
}

async function changeWorkspaceDocumentation(temporary: string, root: string, mode: string) {
  if (mode === "input")
    await writeFile(join(temporary, "documentation/inputs/guide.md"), "Changed source.");
  if (mode === "output") await writeFile(join(root, "guide.md"), "Changed guide.");
  if (mode === "receipt") {
    const path = join(root, "guide.md.receipt.json");
    const receipt = JSON.parse(await readFile(path, "utf8"));
    receipt.id = "another-guide";
    await writeFile(path, JSON.stringify(receipt));
  }
}
