import { spyOn } from "bun:test";
import { createHash } from "node:crypto";
import * as filesystem from "node:fs/promises";
import { lstat, rm, symlink, writeFile } from "node:fs/promises";
import { documentationPaths } from "@titan/config";
import type { PortableDocumentation } from "@titan/types";
import { serverFixture } from "./server.ts";

function digest(value: string | Buffer) {
  return createHash("sha256").update(value).digest("hex");
}
function imageOwnerFixture(payload: PortableDocumentation, mode: string): string {
  if (!mode.includes("owner-image")) return "dashboard-skill.png";
  const access = mode.startsWith("access");
  const id = access ? "account-sign-in" : "private-catalog-items";
  const name = access ? "dashboard-access-1440.png" : "private-catalog.png";
  const producer = payload.manifest?.producers[0];
  const first = payload.guides[0];
  const encoded = payload.images["dashboard-skill.png"];
  if (!producer || !first || !encoded) throw new Error("Missing image owner fixture.");
  const hash = digest(Buffer.from(encoded, "base64"));
  const borrowed = mode.endsWith("borrowed");
  payload.manifest?.producers.push({ ...producer, id, stage: `${producer.stage}.${id}` });
  payload.guides.push({
    ...first,
    id,
    receipt: { ...first.receipt, id, images: { [name]: borrowed ? "0".repeat(64) : hash } },
  });
  first.receipt.images = borrowed ? { [name]: hash } : {};
  payload.images = { [name]: encoded };
  return name;
}
export async function sourceDocumentation(mode: string) {
  const archive = documentationPaths().archive;
  if (!archive || (await Bun.file(archive).exists())) throw new Error("An archive already exists.");
  const fixture = await serverFixture();
  const fault =
    mode === "file-error"
      ? spyOn(filesystem, "lstat").mockImplementation(async () => {
          throw Object.assign(new Error("Synthetic access error"), { code: "EACCES" });
        })
      : undefined;
  const input = "# Private installed guide\n\nRead this guide.\n";
  const output = "# Private installed guide\n\nRead the checked results.\n";
  const image = Buffer.from("synthetic image bytes");
  const payload: PortableDocumentation = {
    version: 1,
    manifest: {
      version: 1,
      producers: [
        {
          id: "dashboard-catalog",
          input: "documentation/inputs/dashboard.md",
          stage: ".titan-delivery/documentation-stage/dashboard.md",
          scenario: "testing/e2e/server/dashboard.test.ts",
          promotion: "blocked-until-complete-documentation-gate",
        },
      ],
    },
    guides: [
      {
        id: "dashboard-catalog",
        input,
        output,
        receipt: {
          id: "dashboard-catalog",
          inputSha256: digest(input),
          outputSha256: digest(output),
          images: { "dashboard-skill.png": digest(image) },
        },
      },
    ],
    images: { "dashboard-skill.png": image.toString("base64") },
  };
  const pictureName = imageOwnerFixture(payload, mode);
  if (mode.startsWith("no-manifest")) payload.manifest = null;
  if (mode === "no-manifest-empty") payload.guides = [];
  const guide = payload.guides[0];
  if (!guide && mode !== "no-manifest-empty") throw new Error("Missing fixture guide.");
  try {
    if (mode === "input" && guide) guide.input += "Changed";
    if (mode === "output" && guide) guide.output += "Changed";
    if (mode === "missing") payload.guides = [];
    if (mode === "image")
      payload.images["dashboard-skill.png"] = Buffer.from("changed").toString("base64");
    if (mode === "link") await symlink(new URL("../../package.json", import.meta.url), archive);
    else
      await writeFile(archive, mode === "malformed" ? "{" : JSON.stringify(payload), {
        flag: "wx",
        mode: 0o600,
      });
    const page = await fetch(
      new URL("/dashboard?view=docs&doc=dashboard-catalog", fixture.server.url),
    );
    const text = await page.text();
    const picture = await fetch(new URL(`/dashboard-images/${pictureName}`, fixture.server.url));
    return {
      status: page.status,
      guide: text.includes("Private installed guide"),
      image: picture.status,
    };
  } finally {
    fault?.mockRestore();
    await lstat(archive)
      .then(() => rm(archive))
      .catch(() => undefined);
    await fixture.close();
  }
}
