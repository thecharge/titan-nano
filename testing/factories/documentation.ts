import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { DashboardImages, DashboardSettings } from "@titan/constants";
import { DocumentationManifestSchema } from "@titan/types";

export async function stageGuide(id: string, lines: readonly string[]): Promise<void> {
  const { documentImageTargets } = await import("../../tooling/scripts/document-links.ts");
  const root = new URL("../../", import.meta.url);
  const manifest = DocumentationManifestSchema.parse(
    JSON.parse(await readFile(new URL("documentation/producers.json", root), "utf8")),
  );
  const producer = manifest.producers.find((entry) => entry.id === id);
  if (producer === undefined) throw new Error("The guide has no registered producer.");
  const input = await readFile(new URL(producer.input, root), "utf8");
  const hash = createHash("sha256").update(input).digest("hex");
  const results = [
    "## Test results",
    "",
    `Producer: \`${id}\`.`,
    "",
    ...lines,
    "",
    `Runtime: Bun ${Bun.version}.`,
    "",
    `Input SHA-256: \`${hash}\`.`,
    "",
    "This output remains staged. The complete documentation gate has not passed.",
  ].join("\n");
  const destination = new URL(producer.stage, root);
  await mkdir(new URL("./", destination), { recursive: true });
  const output = input.replace("{{results}}", results);
  const images: Record<string, string> = {};
  for (const target of documentImageTargets(output)) {
    const name = target.startsWith(DashboardSettings.imagePrefix)
      ? target.slice(DashboardSettings.imagePrefix.length)
      : target;
    if (!DashboardImages.some((image) => image === name))
      throw new Error("The guide references an unregistered image.");
    images[name] = createHash("sha256")
      .update(await readFile(new URL(name, destination)))
      .digest("hex");
  }
  await writeFile(destination, output);
  await writeFile(
    new URL(`${producer.stage}.receipt.json`, root),
    JSON.stringify({
      id,
      inputSha256: hash,
      outputSha256: createHash("sha256").update(output).digest("hex"),
      images,
    }),
  );
}
