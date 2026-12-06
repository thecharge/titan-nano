import { readFileBytes } from "@titan/streams";
import { DocumentationManifestSchema } from "@titan/types";
import { inspectPlainText } from "../../tooling/scripts/plain-text.ts";
import { workspaceRoot } from "./paths.ts";

export const readmeTextCases = [
  { text: "Read the current version before you edit it.", accepted: true },
  { text: "Start Titan. Open the dashboard.", accepted: true },
  { text: "Start Titan\u2014then open the dashboard.", accepted: false },
  { text: "Open the dash\u200bboard.", accepted: false },
];

export function acceptedReadmeText(text: string): boolean {
  return !/[^\t\n\r -~]/u.test(text) && inspectPlainText(text, "README.md", null).length === 0;
}

export async function readmeInput(): Promise<string> {
  return (
    await readFileBytes(`${workspaceRoot}/documentation/inputs/project-readme.md`, 65536)
  ).toString();
}

export async function nonAsciiCopy(): Promise<string[]> {
  const findings: string[] = [];
  for (const pattern of ["packages/messages/src/*.ts", "documentation/inputs/*.md"]) {
    findings.push(...(await scanCopy(pattern)));
  }
  return findings;
}

export async function currentReadme(): Promise<string> {
  return (await readFileBytes(`${workspaceRoot}/README.md`, 65536)).toString();
}

export const readmeReferenceCases = [
  { text: "?view=docs&doc=about-and-startup)", accepted: true },
  { text: "?view=docs&doc=installed-sdk-consumer)", accepted: true },
  { text: "?view=docs&doc=installed-sdk)", accepted: false },
  { text: "?view=docs&doc=missing-guide)", accepted: false },
];

export async function unknownReadmeGuides(text: string): Promise<string[]> {
  const manifest = DocumentationManifestSchema.parse(
    JSON.parse(
      (await readFileBytes(`${workspaceRoot}/documentation/producers.json`, 131072)).toString(),
    ),
  );
  const known = new Set(manifest.producers.map((producer) => producer.id));
  return [...text.matchAll(/[?&]doc=([a-z0-9-]+)/g)]
    .map((match) => match[1] ?? "")
    .filter((id) => !known.has(id));
}

async function scanCopy(pattern: string): Promise<string[]> {
  const findings: string[] = [];
  for await (const name of new Bun.Glob(pattern).scan({ cwd: workspaceRoot })) {
    const text = (await readFileBytes(`${workspaceRoot}/${name}`, 131072)).toString();
    if (/[^\t\n\r -~]/u.test(text)) findings.push(name);
  }
  return findings;
}
