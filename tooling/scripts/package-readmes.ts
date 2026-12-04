import { join } from "node:path";
import {
  BoundaryReadLimit,
  FileEncoding,
  PackageReadme,
  ReadmeFinding,
  TextSymbol,
} from "@titan/constants";

import { readInventoryBytes } from "./inventory-bytes.ts";

export async function inspectReadme(name: string, text: string): Promise<ReadmeFinding[]> {
  const findings: ReadmeFinding[] = [];
  if (!text.startsWith(PackageReadme.Title + name + TextSymbol.Newline))
    findings.push(ReadmeFinding.Title);
  for (const section of PackageReadme.Sections) {
    const offset = text.indexOf(section + TextSymbol.Newline);
    if (offset < 0) {
      findings.push(ReadmeFinding.Sections);
      continue;
    }
    const body = text.slice(offset + section.length).trimStart();
    if (!body || PackageReadme.HeadingPattern.test(body)) findings.push(ReadmeFinding.EmptySection);
  }
  return findings;
}

export async function checkPackageReadme(
  root: string,
  directory: string,
  name: string,
): Promise<ReadmeFinding[]> {
  if (directory === TextSymbol.Dot) return [];
  const file = join(root, directory, PackageReadme.File);
  if (!(await Bun.file(file).exists())) return [ReadmeFinding.Missing];
  return inspectReadme(
    name,
    (await readInventoryBytes(file, BoundaryReadLimit.ManifestBytes)).toString(FileEncoding.Utf8),
  );
}
