import { spyOn } from "bun:test";
import { createHash } from "node:crypto";
import * as filesystem from "node:fs/promises";
import { lstat, rm, symlink, writeFile } from "node:fs/promises";
import { documentationPaths } from "@titan/config";
import { serverFixture } from "./server.ts";

function digest(value: string | Buffer) {
  return createHash("sha256").update(value).digest("hex");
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
  const payload = {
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
  const guide = payload.guides[0];
  if (!guide) throw new Error("Missing fixture guide.");
  try {
    if (mode === "input") guide.input += "Changed";
    if (mode === "output") guide.output += "Changed";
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
    const picture = await fetch(
      new URL("/dashboard-images/dashboard-skill.png", fixture.server.url),
    );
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
    await fixture.server.stop(true);
    await fixture.telemetry.shutdown();
    await fixture.database.close();
  }
}
