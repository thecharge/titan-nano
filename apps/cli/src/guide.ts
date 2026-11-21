import { resolve } from "node:path";
import { FileEncoding, GuideExamples, IoLimit, Packaging, SkillDocument } from "@titan/constants";
import { all } from "@titan/core";
import {
  guideExampleSection,
  guideExamplesHeading,
  guideSchemaSection,
  installedSkill,
  invalidTitanSkill,
} from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import { workflowJsonSchema } from "@titan/workflow";
import { exists } from "@titan/workspace";

async function examplesRoot(): Promise<string> {
  const candidates = GuideExamples.RootPaths.map((path) => resolve(import.meta.dir, path));
  const found = await all(
    candidates.map((candidate) => async () => exists(resolve(candidate, GuideExamples.Folder))),
  );
  return candidates[found.indexOf(true)] ?? candidates[0] ?? import.meta.dir;
}

export function schemaText(): string {
  return JSON.stringify(workflowJsonSchema(), null, 2);
}

async function guideDocument() {
  const root = await examplesRoot();
  const source = resolve(root, GuideExamples.SkillSource);
  const path = (await exists(source)) ? source : resolve(root, Packaging.SkillAsset);
  const document = await readFileBytes(path, IoLimit.DataBytes);
  const skill = SkillDocument.Header.exec(document.toString(FileEncoding.Utf8));
  if (!skill?.[1] || !skill[2]) throw new Error(invalidTitanSkill);
  const examples = await all(
    GuideExamples.Names.map(
      (name) => async () =>
        guideExampleSection(
          `${name}${GuideExamples.Extension}`,
          await Bun.file(
            resolve(root, GuideExamples.Folder, `${name}${GuideExamples.Extension}`),
          ).text(),
        ),
    ),
  );
  const guide = [
    skill[2],
    guideSchemaSection(schemaText()),
    guideExamplesHeading,
    ...examples,
  ].join(GuideExamples.Joiner);
  return { header: skill[1], guide, path };
}

export async function renderGuide(): Promise<string> {
  return (await guideDocument()).guide;
}

export async function renderSkill() {
  const { header, guide, path } = await guideDocument();
  return { source: path, text: installedSkill(header, guide) };
}
