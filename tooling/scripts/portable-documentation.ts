import { createHash } from "node:crypto";
import { realpath } from "node:fs/promises";
import { basename, join, resolve, sep } from "node:path";
import {
  DashboardImages,
  DashboardSettings,
  ErrorCode,
  LifecycleContainer,
  PortableDocumentationSettings,
} from "@titan/constants";
import { readFileBytes } from "@titan/streams";
import {
  DocumentationManifestSchema,
  DocumentationReceiptSchema,
  type PortableDocumentation,
  PortableDocumentationSchema,
  type PortableGuide,
} from "@titan/types";

function hash(bytes: Uint8Array): string {
  return createHash(DashboardSettings.sha256).update(bytes).digest(DashboardSettings.hex);
}
async function bytes(root: string, name: string, limit: number) {
  const base = await realpath(root);
  const path = resolve(base, name);
  if (!path.startsWith(base + sep) || (await realpath(path)) !== path)
    throw new Error(ErrorCode.invalid);
  return readFileBytes(path, limit);
}
async function guide(
  root: string,
  id: string,
  input: string,
  stage: string,
): Promise<PortableGuide | null> {
  try {
    const source = await bytes(root, input, DashboardSettings.documentLimit);
    const output = await bytes(root, stage, DashboardSettings.documentLimit);
    const receipt = DocumentationReceiptSchema.parse(
      JSON.parse(
        (
          await bytes(
            root,
            stage + DashboardSettings.receiptSuffix,
            DashboardSettings.documentLimit,
          )
        ).toString(),
      ),
    );
    if (
      receipt.id !== id ||
      hash(source) !== receipt.inputSha256 ||
      hash(output) !== receipt.outputSha256
    )
      return null;
    return { id, input: source.toString(), output: output.toString(), receipt };
  } catch {
    return null;
  }
}
export async function packageDocumentation(root: string): Promise<Buffer> {
  const result: PortableDocumentation = {
    version: PortableDocumentationSettings.version,
    manifest: null,
    guides: [],
    images: {},
  };
  const manifest = await bytes(
    root,
    DashboardSettings.documentManifest,
    DashboardSettings.documentLimit,
  ).catch((error: unknown) => {
    if (
      error instanceof Error &&
      Reflect.get(error, LifecycleContainer.errorCode) === LifecycleContainer.missing
    )
      return null;
    throw error;
  });
  if (manifest)
    result.manifest = DocumentationManifestSchema.parse(JSON.parse(manifest.toString()));
  for (const entry of result.manifest?.producers ?? []) {
    const checked = await guide(root, entry.id, entry.input, entry.stage);
    if (checked) result.guides.push(checked);
  }
  for (const name of DashboardImages) {
    const image = await bytes(
      root,
      join(DashboardSettings.documentRoot, basename(name)),
      DashboardSettings.imageLimit,
    ).catch(() => null);
    const digest = image ? hash(image) : null;
    if (image && result.guides.some((entry) => entry.receipt.images[name] === digest))
      result.images[name] = image.toString(PortableDocumentationSettings.encoding);
  }
  const output = Buffer.from(JSON.stringify(PortableDocumentationSchema.parse(result)));
  if (output.byteLength > PortableDocumentationSettings.maximumBytes)
    throw new Error(ErrorCode.invalid);
  return output;
}
