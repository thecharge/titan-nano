import { createHash } from "node:crypto";
import { lstat, realpath } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import {
  DashboardImages,
  DashboardSettings,
  ErrorCode,
  PortableDocumentationSettings,
} from "@titan/constants";
import { ReleaseMessages } from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import {
  DocumentationManifestSchema,
  DocumentationReceiptSchema,
  type PortableDocumentation,
  PortableDocumentationSchema,
  type PortableGuide,
  type VerifiedStage,
  VerifiedStageSchema,
} from "@titan/types";
import { documentImageTargets } from "./document-links.ts";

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
async function stageExists(root: string): Promise<boolean> {
  try {
    return (await lstat(resolve(root, DashboardSettings.documentRoot))).isDirectory();
  } catch {
    return false;
  }
}
async function loadFallbackStage(root: string): Promise<VerifiedStage | null> {
  if (await stageExists(root)) return null;
  const raw = await bytes(
    root,
    DashboardSettings.verifiedStage,
    PortableDocumentationSettings.maximumBytes,
  );
  return VerifiedStageSchema.parse(JSON.parse(raw.toString()));
}
async function guide(
  root: string,
  id: string,
  input: string,
  stage: string,
  fallback: VerifiedStage | null,
): Promise<PortableGuide> {
  const source = await bytes(root, input, DashboardSettings.documentLimit);
  const entry = fallback?.guides[id];
  const output = entry
    ? Buffer.from(entry.output)
    : await bytes(root, stage, DashboardSettings.documentLimit);
  const receipt = entry
    ? entry.receipt
    : DocumentationReceiptSchema.parse(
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
    throw new Error(ReleaseMessages.documentation);
  return { id, input: source.toString(), output: output.toString(), receipt };
}
async function appendImages(
  root: string,
  checked: PortableGuide,
  result: PortableDocumentation,
  remaining: number,
  imageRoot: string,
) {
  for (const target of documentImageTargets(checked.output)) {
    const name = target.startsWith(DashboardSettings.imagePrefix)
      ? target.slice(DashboardSettings.imagePrefix.length)
      : target;
    const key = DashboardImages.find((entry) => entry === name);
    if (!key) throw new Error(ReleaseMessages.documentation);
    const saved = result.images[key];
    const image =
      saved === undefined
        ? await bytes(root, join(imageRoot, key), DashboardSettings.imageLimit)
        : Buffer.from(saved, PortableDocumentationSettings.encoding);
    if (checked.receipt.images[key] !== hash(image))
      throw new Error(ReleaseMessages.documentation, {
        cause: { guideId: checked.id, image: key },
      });
    if (saved !== undefined) continue;
    const encoded = image.toString(PortableDocumentationSettings.encoding);
    remaining = reserve(
      remaining,
      JSON.stringify(key).length +
        1 +
        JSON.stringify(encoded).length +
        Number(Object.keys(result.images).length > 0),
    );
    result.images[key] = encoded;
  }
  return remaining;
}
function reserve(remaining: number, amount: number): number {
  if (amount > remaining) throw new Error(ReleaseMessages.documentation);
  return remaining - amount;
}
async function collectDocumentation(root: string): Promise<Buffer> {
  const fallback = await loadFallbackStage(root);
  const imageRoot = fallback ? DashboardSettings.committedImages : DashboardSettings.documentRoot;
  const manifest = DocumentationManifestSchema.parse(
    JSON.parse(
      (
        await bytes(root, DashboardSettings.documentManifest, DashboardSettings.documentLimit)
      ).toString(),
    ),
  );
  const result: PortableDocumentation = {
    version: PortableDocumentationSettings.version,
    manifest,
    guides: [],
    images: {},
  };
  let remaining = reserve(
    PortableDocumentationSettings.maximumBytes,
    Buffer.byteLength(JSON.stringify(result)),
  );
  for (const entry of manifest.producers) {
    const checked = await guide(root, entry.id, entry.input, entry.stage, fallback);
    remaining = reserve(
      remaining,
      Buffer.byteLength(JSON.stringify(checked)) + Number(result.guides.length > 0),
    );
    result.guides.push(checked);
    remaining = await appendImages(root, checked, result, remaining, imageRoot);
  }
  return Buffer.from(JSON.stringify(PortableDocumentationSchema.parse(result)));
}

export async function packageDocumentation(root: string): Promise<Buffer> {
  try {
    return await collectDocumentation(root);
  } catch (error) {
    throw new Error(ReleaseMessages.documentation, { cause: error });
  }
}
