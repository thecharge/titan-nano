import { DocumentCheck, PlainFindingKind } from "@titan/constants";
import type { PlainFinding } from "@titan/types";

function cleanPlainLine(line: string): string {
  return line
    .replace(DocumentCheck.InlineCode, DocumentCheck.Placeholder)
    .replace(DocumentCheck.Quoted, DocumentCheck.Placeholder)
    .replace(DocumentCheck.Link, DocumentCheck.LinkLabel)
    .replace(DocumentCheck.Url, DocumentCheck.Placeholder);
}

function sentenceFindings(body: string, file: string, line: number): PlainFinding[] {
  const findings: PlainFinding[] = [];
  const parts = body.slice(0, 2).includes(DocumentCheck.Pipe)
    ? body.split(DocumentCheck.Pipe)
    : [body];
  const sentences = parts.flatMap((part) => part.split(DocumentCheck.Sentences));
  for (const sentence of sentences) {
    if ([...sentence.matchAll(DocumentCheck.WordsPattern)].length > DocumentCheck.Words)
      findings.push({ kind: PlainFindingKind.Long, file, line, detail: sentence });
    if (DocumentCheck.CodeStart.test(sentence.replace(DocumentCheck.TrimCode, DocumentCheck.Empty)))
      findings.push({ kind: PlainFindingKind.Code, file, line, detail: sentence });
  }
  return findings;
}

function lineFindings(
  raw: string,
  file: string,
  line: number,
  tasks: Set<string> | null,
): PlainFinding[] {
  const text = cleanPlainLine(raw);
  const findings = sentenceFindings(
    text.replace(DocumentCheck.Prefix, DocumentCheck.Empty),
    file,
    line,
  );
  for (const match of text.matchAll(DocumentCheck.Vague))
    findings.push({ kind: PlainFindingKind.Vague, file, line, detail: match[0] });
  if (!tasks) return findings;
  for (const match of raw.matchAll(DocumentCheck.TaskReference)) {
    if (match[1] && !tasks.has(match[1]))
      findings.push({ kind: PlainFindingKind.Number, file, line, detail: match[1] });
  }
  return findings;
}

export function inspectPlainText(
  text: string,
  file: string,
  tasks: Set<string> | null = null,
): PlainFinding[] {
  let inCode = false;
  const findings: PlainFinding[] = [];
  const lines = text.split(DocumentCheck.Line);
  for (const [index, raw] of lines.entries()) {
    const trimmed = raw.trimStart();
    if (trimmed.startsWith(DocumentCheck.Fence)) {
      inCode = !inCode;
      continue;
    }
    if (
      inCode ||
      trimmed.startsWith(DocumentCheck.Quote) ||
      trimmed.startsWith(DocumentCheck.TableRule)
    )
      continue;
    findings.push(...lineFindings(raw, file, index + 1, tasks));
  }
  return findings;
}
