import { createHash } from "node:crypto";
import { realpath } from "node:fs/promises";
import { basename, join } from "node:path";
import { documentationPaths } from "@titan/config";
import {
  DashboardDocsText,
  DashboardImageGuides,
  DashboardImages,
  DashboardSettings,
  ErrorCode,
  PortableDocumentationSettings,
  ServerSettings,
  TextSymbol,
} from "@titan/constants";
import {
  dashboardDocs,
  dashboardGuideName,
  dashboardLink,
  dashboardMarkdown,
  dashboardUnavailable,
} from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import {
  DocumentationManifestSchema,
  type DocumentationProducer,
  DocumentationReceiptSchema,
  type PortableGuide,
} from "@titan/types";

import { portableDocumentation } from "./portable-documentation.ts";

function digest(bytes: Uint8Array): string {
  return createHash(DashboardSettings.sha256).update(bytes).digest(DashboardSettings.hex);
}
async function manifest() {
  const portable = await portableDocumentation();
  if (portable) return portable.manifest ?? { producers: [] };
  return DocumentationManifestSchema.parse(
    JSON.parse(
      (
        await readFileBytes(documentationPaths().manifest, DashboardSettings.documentLimit)
      ).toString(),
    ),
  );
}
async function documentFile(name: string, limit: number): Promise<Buffer> {
  const portable = await portableDocumentation();
  if (portable) {
    const key = DashboardImages.find((entry) => entry === name);
    const encoded = key ? portable.images[key] : undefined;
    if (encoded === undefined) throw new Error(ErrorCode.invalid);
    const bytes = Buffer.from(encoded, PortableDocumentationSettings.encoding);
    if (bytes.byteLength > limit) throw new Error(ErrorCode.invalid);
    return bytes;
  }
  const root = documentationPaths().root;
  if ((await realpath(root)) !== root || basename(name) !== name)
    throw new Error(ErrorCode.invalid);
  return readFileBytes(join(root, name), limit);
}
function portableGuide(guide: PortableGuide) {
  const output = Buffer.from(guide.output);
  if (
    guide.id !== guide.receipt.id ||
    digest(Buffer.from(guide.input)) !== guide.receipt.inputSha256 ||
    digest(output) !== guide.receipt.outputSha256
  )
    throw new Error(ErrorCode.invalid);
  return { output, receipt: guide.receipt };
}
async function checkedGuide(current: DocumentationProducer) {
  const portable = await portableDocumentation();
  if (portable) {
    const guide = portable.guides.find((entry) => entry.id === current.id);
    if (!guide) throw new Error(ErrorCode.invalid);
    return portableGuide(guide);
  }
  const output = await documentFile(basename(current.stage), DashboardSettings.documentLimit);
  const receipt = DocumentationReceiptSchema.parse(
    JSON.parse(
      (
        await documentFile(
          basename(current.stage) + DashboardSettings.receiptSuffix,
          DashboardSettings.documentLimit,
        )
      ).toString(),
    ),
  );
  const input = await readFileBytes(
    join(documentationPaths().source, current.input),
    DashboardSettings.documentLimit,
  );
  if (
    receipt.id !== current.id ||
    digest(input) !== receipt.inputSha256 ||
    digest(output) !== receipt.outputSha256
  )
    throw new Error(ErrorCode.invalid);
  return { output, receipt };
}
export async function documentationPage(id?: string): Promise<string> {
  const entries = (await manifest()).producers;
  const current = entries.find((entry) => entry.id === (id ?? entries[0]?.id));
  const navigation = entries
    .map((entry) =>
      dashboardLink(
        dashboardGuideName(entry.id),
        DashboardSettings.docsHref + DashboardDocsText.query + entry.id,
        entry.id === current?.id,
      ),
    )
    .join(TextSymbol.Empty);
  if (!current) return dashboardDocs(navigation, dashboardUnavailable());
  try {
    const { output } = await checkedGuide(current);
    return dashboardDocs(navigation, dashboardMarkdown(output.toString()));
  } catch {
    return dashboardDocs(navigation, dashboardUnavailable());
  }
}
export async function dashboardImage(path: string): Promise<Response> {
  const name = path.slice(DashboardSettings.imagePrefix.length);
  if (!DashboardImages.some((entry) => entry === name))
    return new Response(null, { status: ServerSettings.missing });
  try {
    const bytes = await documentFile(name, DashboardSettings.imageLimit);
    const entries = (await manifest()).producers;
    const current = entries.find((entry) => entry.id === DashboardImageGuides[name]) ?? entries[0];
    if (!current) throw new Error(ErrorCode.invalid);
    const { receipt } = await checkedGuide(current);
    if (receipt.images[name] !== digest(bytes)) throw new Error(ErrorCode.invalid);
    return new Response(new Uint8Array(bytes), {
      headers: {
        [DashboardSettings.contentType]: DashboardSettings.png,
        [DashboardSettings.contentOptions]: DashboardSettings.noSniff,
        [DashboardSettings.cache]: DashboardSettings.noStore,
      },
    });
  } catch {
    return new Response(null, { status: ServerSettings.missing });
  }
}
