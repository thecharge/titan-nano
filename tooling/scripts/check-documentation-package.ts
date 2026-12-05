import { resolve } from "node:path";
import { HookFile } from "@titan/constants";
import { ReleaseMessages } from "@titan/messages";
import { PortableDocumentationSchema } from "@titan/types";
import { packageDocumentation } from "./portable-documentation.ts";

export async function checkDocumentationPackage(root: string): Promise<void> {
  const bytes = await packageDocumentation(root);
  const result = PortableDocumentationSchema.parse(JSON.parse(bytes.toString()));
  console.log(ReleaseMessages.documentationChecked, {
    guides: result.guides.length,
    bytes: bytes.byteLength,
  });
}

if (import.meta.main)
  await checkDocumentationPackage(resolve(import.meta.dir, HookFile.RepositoryRoot));
