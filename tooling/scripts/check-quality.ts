import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { Development, HookFile, OwnedSource, QualityLimits, Text } from "@titan/constants";
import { QualityMessages, qualityFinding, qualityLocation, qualitySummary } from "@titan/messages";
import type { FunctionQuality } from "@titan/types";
import ts from "typescript";
import { ownedSources } from "./owned-sources.ts";

function branch(node: ts.Node): boolean {
  return (
    ts.isIfStatement(node) ||
    ts.isConditionalExpression(node) ||
    ts.isCaseClause(node) ||
    ts.isCatchClause(node) ||
    ts.isIterationStatement(node, false) ||
    (ts.isBinaryExpression(node) &&
      [
        ts.SyntaxKind.AmpersandAmpersandToken,
        ts.SyntaxKind.BarBarToken,
        ts.SyntaxKind.QuestionQuestionToken,
      ].includes(node.operatorToken.kind))
  );
}

function measure(body: ts.Node, source: ts.SourceFile, file: string): FunctionQuality {
  let statements = 0;
  let branches = 0;
  const visit = (node: ts.Node): void => {
    if (node !== body && ts.isFunctionLike(node)) return;
    if (ts.isStatement(node) && !ts.isBlock(node)) statements++;
    if (branch(node)) branches++;
    ts.forEachChild(node, visit);
  };
  visit(body);
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    true,
    ts.LanguageVariant.Standard,
    body.getText(source),
  );
  const hash = createHash(Text.sha256);
  let tokens = 0;
  let token = scanner.scan();
  while (token !== ts.SyntaxKind.EndOfFileToken) {
    hash.update(JSON.stringify([token, scanner.getTokenText()]));
    tokens++;
    token = scanner.scan();
  }
  return {
    file,
    line: source.getLineAndCharacterOfPosition(body.getStart(source)).line + 1,
    statements,
    branches,
    tokens,
    digest: hash.digest(Text.hex),
  };
}

export function functionQuality(
  text: string,
  file: string = Development.SourceFile,
): FunctionQuality[] {
  if (Buffer.byteLength(text) > OwnedSource.MaximumSourceBytes)
    throw new RangeError(QualityMessages.limit);
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const results: FunctionQuality[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isFunctionLike(node) && QualityLimits.body in node && node.body)
      results.push(measure(node.body, source, file));
    if (results.length > QualityLimits.functions) throw new RangeError(QualityMessages.limit);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return results;
}

export function qualityFindings(functions: readonly FunctionQuality[]): string[] {
  if (functions.length > QualityLimits.functions) throw new RangeError(QualityMessages.limit);
  const findings: string[] = [];
  const bodies = new Map<string, string>();
  for (const item of functions) {
    const location = qualityLocation(item.file, item.line);
    if (item.statements > QualityLimits.statements)
      findings.push(qualityFinding(location, QualityMessages.large));
    if (item.branches > QualityLimits.branches)
      findings.push(qualityFinding(location, QualityMessages.branches));
    if (item.tokens >= QualityLimits.duplicateTokens) {
      const previous = bodies.get(item.digest);
      if (previous) findings.push(qualityFinding(location, QualityMessages.duplicate, previous));
      bodies.set(item.digest, location);
    }
  }
  return findings;
}

export async function checkQuality(
  root = resolve(import.meta.dir, HookFile.RepositoryRoot),
): Promise<number> {
  const functions: FunctionQuality[] = [];
  let files = 0;
  for await (const [file, text] of ownedSources(root)) {
    if (!QualityLimits.productPrefixes.some((prefix) => file.startsWith(prefix))) continue;
    if (++files > QualityLimits.files) throw new RangeError(QualityMessages.limit);
    functions.push(...functionQuality(text, file));
    if (functions.length > QualityLimits.functions) throw new RangeError(QualityMessages.limit);
  }
  if (!files) throw new RangeError(QualityMessages.limit);
  console.log(
    qualitySummary(
      files,
      functions.length,
      Math.max(0, ...functions.map((item) => item.statements)),
      Math.max(0, ...functions.map((item) => item.branches)),
    ),
  );
  const findings = qualityFindings(functions);
  for (const finding of findings) console.error(finding);
  return findings.length ? 1 : 0;
}

if (import.meta.main) process.exitCode = await checkQuality();
