import { resolve } from "node:path";
import { DashboardImages, DashboardSettings, GuideInputSettings, HookFile } from "@titan/constants";
import { DocumentLinkMessage } from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import { DocumentationManifestSchema } from "@titan/types";
import { documentImageTargets } from "./document-links.ts";

export function validGuideImages(input: string): boolean {
  return documentImageTargets(input).every((target) => {
    const name = target.startsWith(DashboardSettings.imagePrefix)
      ? target.slice(DashboardSettings.imagePrefix.length)
      : target;
    return DashboardImages.some((image) => image === name);
  });
}

export async function checkDocumentationInputs(root: string): Promise<number> {
  const manifest = DocumentationManifestSchema.parse(
    JSON.parse(
      (
        await readFileBytes(
          resolve(root, GuideInputSettings.manifest),
          GuideInputSettings.maximumBytes,
        )
      ).toString(),
    ),
  );
  for (const producer of manifest.producers) {
    const input = (
      await readFileBytes(resolve(root, producer.input), GuideInputSettings.maximumBytes)
    ).toString();
    if (!validGuideImages(input)) {
      console.error(producer.input, DocumentLinkMessage.GuideImages);
      return 1;
    }
  }
  return 0;
}

if (import.meta.main)
  process.exitCode = await checkDocumentationInputs(
    resolve(import.meta.dir, HookFile.RepositoryRoot),
  );
