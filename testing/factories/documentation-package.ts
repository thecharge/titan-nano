import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PortableDocumentationSettings } from "@titan/constants";
import {
  DocumentationManifestSchema,
  DocumentationReceiptSchema,
  PortableDocumentationSchema,
} from "@titan/types";
import { packServer } from "../../tooling/scripts/pack.ts";
import { packageDocumentation } from "../../tooling/scripts/portable-documentation.ts";
import {
  portableDocumentationInputs,
  portableDocumentationSource,
} from "./portable-documentation.ts";

const stage = ".titan-delivery/documentation-stage/guide.md";
const input = "documentation/inputs/guide.md";
const picture = ".titan-delivery/documentation-stage/dashboard-skill.png";
const manifestName = "documentation/producers.json";
function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
async function rewriteOutput(root: string, value: string) {
  await writeFile(join(root, stage), value);
  const receipt = DocumentationReceiptSchema.parse(
    JSON.parse(await readFile(join(root, `${stage}.receipt.json`), "utf8")),
  );
  await writeFile(
    join(root, `${stage}.receipt.json`),
    JSON.stringify({ ...receipt, outputSha256: digest(value) }),
  );
}
async function changePackage(root: string, mode: string) {
  if (mode === "missing-manifest") await rm(join(root, manifestName));
  if (mode === "missing-output") await rm(join(root, stage));
  if (mode === "missing-input") await rm(join(root, input));
  if (mode === "missing-receipt") await rm(join(root, `${stage}.receipt.json`));
  if (mode === "changed-output") await writeFile(join(root, stage), "Changed output fixture.");
  if (mode === "changed-input") await writeFile(join(root, input), "Changed input fixture.");
  if (mode === "missing-image") await rm(join(root, picture));
  if (mode === "changed-image") await writeFile(join(root, picture), "Changed image fixture.");
  if (mode === "wrong-receipt") await writeFile(join(root, `${stage}.receipt.json`), "{}");
  if (mode === "unknown-image")
    await rewriteOutput(root, "![Unknown](/dashboard-images/private.png)");
  if (mode === "external-image")
    await rewriteOutput(root, "![External](https://external.invalid/private.png)");
  if (mode === "duplicate-id" || mode === "duplicate-stage") await duplicateProducer(root, mode);
  if (mode === "borrowed-image-proof") await sharedImageProof(root, false);
  if (mode === "oversized-images") await oversizedImages(root);
  if (mode === "oversized-guides") await oversizedGuides(root);
  if (mode === "linked-image") {
    await writeFile(join(root, "private-image.png"), "Private fixture bytes.");
    await rm(join(root, picture));
    await symlink(join(root, "private-image.png"), join(root, picture));
  }
}

async function oversizedImages(root: string) {
  await rewriteOutput(root, "![One](dashboard-skill.png)\n\n![Two](dashboard-json.png)\n");
  const image = Buffer.alloc(Math.ceil(PortableDocumentationSettings.maximumBytes / 2));
  const hash = createHash("sha256").update(image).digest("hex");
  const receipt = DocumentationReceiptSchema.parse(
    JSON.parse(await readFile(join(root, `${stage}.receipt.json`), "utf8")),
  );
  for (const name of ["dashboard-skill.png", "dashboard-json.png"])
    await writeFile(join(root, ".titan-delivery/documentation-stage", name), image);
  await writeFile(
    join(root, `${stage}.receipt.json`),
    JSON.stringify({
      ...receipt,
      images: { "dashboard-skill.png": hash, "dashboard-json.png": hash },
    }),
  );
}
async function oversizedGuides(root: string) {
  const manifest = DocumentationManifestSchema.parse(
    JSON.parse(await readFile(join(root, manifestName), "utf8")),
  );
  const first = manifest.producers[0];
  if (!first) throw new Error("The documentation fixture producer is missing.");
  const content = "a".repeat(200000);
  const hash = digest(content);
  await writeFile(join(root, input), content);
  const producers = [];
  const count = Math.ceil(PortableDocumentationSettings.maximumBytes / 400000) + 2;
  for (let index = 0; index < count; index++) {
    const entry = {
      ...first,
      id: `guide-${index}`,
      stage: `.titan-delivery/documentation-stage/guide-${index}.md`,
    };
    producers.push(entry);
    await writeFile(join(root, entry.stage), content);
    await writeFile(
      join(root, `${entry.stage}.receipt.json`),
      JSON.stringify({ id: entry.id, inputSha256: hash, outputSha256: hash, images: {} }),
    );
  }
  await writeFile(join(root, manifestName), JSON.stringify({ ...manifest, producers }));
}
async function duplicateProducer(root: string, mode: string) {
  const manifest = DocumentationManifestSchema.parse(
    JSON.parse(await readFile(join(root, manifestName), "utf8")),
  );
  const entry = manifest.producers[0];
  if (!entry) throw new Error("The documentation fixture producer is missing.");
  const duplicate =
    mode === "duplicate-id" ? { ...entry, stage: "other.md" } : { ...entry, id: "other-guide" };
  await writeFile(
    join(root, manifestName),
    JSON.stringify({ ...manifest, producers: [...manifest.producers, duplicate] }),
  );
}
async function sharedImageProof(root: string, checked: boolean) {
  const manifest = DocumentationManifestSchema.parse(
    JSON.parse(await readFile(join(root, manifestName), "utf8")),
  );
  const entry = manifest.producers[0];
  if (!entry) throw new Error("The documentation fixture producer is missing.");
  const second = {
    ...entry,
    id: "other-guide",
    stage: ".titan-delivery/documentation-stage/other.md",
  };
  const receipt = DocumentationReceiptSchema.parse(
    JSON.parse(await readFile(join(root, `${stage}.receipt.json`), "utf8")),
  );
  await writeFile(join(root, second.stage), await readFile(join(root, stage)));
  await writeFile(
    join(root, `${second.stage}.receipt.json`),
    JSON.stringify({ ...receipt, id: second.id, images: checked ? receipt.images : {} }),
  );
  await writeFile(
    join(root, manifestName),
    JSON.stringify({ ...manifest, producers: [...manifest.producers, second] }),
  );
}
export async function refusedDocumentationPackage(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-refused-docs-"));
  try {
    await portableDocumentationSource(root);
    await mkdir(join(root, "dist/preview"), { recursive: true });
    await mkdir(join(root, "dist/plugin"), { recursive: true });
    const archive = join(root, "dist/preview/titan-server-0.2.0-alpha.1.tgz");
    const plugin = join(root, "dist/plugin/documentation.json");
    await writeFile(archive, "Retain the prior archive fixture.");
    await writeFile(plugin, "Retain the prior plugin fixture.");
    await changePackage(root, mode);
    const error = await packServer(root).then(
      () => null,
      (failure: unknown) => failure,
    );
    return {
      refused: error instanceof Error,
      message: error instanceof Error ? error.message : null,
      archive: await readFile(archive, "utf8"),
      plugin: await readFile(plugin, "utf8"),
      leftovers: (await readdir(join(root, "dist/preview"))).filter((name) =>
        name.startsWith(".titan-preview-"),
      ),
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
export async function completeDocumentationPackage(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-complete-docs-"));
  try {
    await portableDocumentationInputs(root);
    await writeFile(
      join(root, ".titan-delivery/documentation-stage/dashboard-json.png"),
      "Unreferenced fixture image.",
    );
    if (mode === "reference")
      await rewriteOutput(
        root,
        "![Example][picture]\n\n[picture]: /dashboard-images/dashboard-skill.png\n\n```markdown\n![Example](private.png)\n```\n",
      );
    if (mode === "reference-first")
      await rewriteOutput(
        root,
        "![Example][picture]\n\n[picture]: /dashboard-images/dashboard-skill.png\n[picture]: private.png\n",
      );
    if (mode === "shared") await sharedImageProof(root, true);
    const result = PortableDocumentationSchema.parse(
      JSON.parse((await packageDocumentation(root)).toString()),
    );
    return {
      guides: result.guides.map((guide) => guide.id),
      images: Object.keys(result.images),
      unusedBytes: JSON.stringify(result).includes("Unreferenced fixture"),
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function refusedDocumentationInputs(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-invalid-guide-inputs-"));
  try {
    await portableDocumentationInputs(root);
    await changePackage(root, mode);
    return await packageDocumentation(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
