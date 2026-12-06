import { resolve } from "node:path";
import { Development, HookFile, SastRule } from "@titan/constants";
import { sastSummary, sastViolation } from "@titan/messages";
import type { SastFinding, SastReport } from "@titan/types";
import ts from "typescript";
import { ownedSources } from "./owned-sources.ts";

function callRule(node: ts.CallExpression, checkSql: boolean): string | null {
  if (ts.isIdentifier(node.expression)) {
    if (node.expression.text === SastRule.Eval) return SastRule.CodeEval;
    if (SastRule.ShellExecs.some((name) => name === node.expression.getText()))
      return SastRule.CodeShell;
    if (node.expression.text === SastRule.CreateHash) return weakHashRule(node.arguments[0]);
  }
  if (!ts.isPropertyAccessExpression(node.expression)) return null;
  const member = node.expression.name.text;
  if (
    ts.isIdentifier(node.expression.expression) &&
    node.expression.expression.text === SastRule.Document &&
    SastRule.DocumentWrites.some((name) => name === member)
  )
    return SastRule.CodeDom;
  if (
    checkSql &&
    member === SastRule.UnsafeSql &&
    node.arguments[0] &&
    ts.isTemplateExpression(node.arguments[0])
  )
    return SastRule.CodeSql;
  if (member === SastRule.CreateHash) return weakHashRule(node.arguments[0]);
  return null;
}

function weakHashRule(argument: ts.Expression | undefined): string | null {
  if (!argument || !ts.isStringLiteralLike(argument)) return null;
  return SastRule.WeakHashes.some((name) => name === argument.text.toLowerCase())
    ? SastRule.CodeHash
    : null;
}

function nodeRule(node: ts.Node, checkSql: boolean): string | null {
  if (ts.isCallExpression(node)) return callRule(node, checkSql);
  if (
    ts.isNewExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === SastRule.Function
  )
    return SastRule.CodeEval;
  if (
    ts.isPropertyAssignment(node) &&
    ts.isIdentifier(node.name) &&
    node.name.text === SastRule.RejectUnauthorized &&
    node.initializer.kind === ts.SyntaxKind.FalseKeyword
  )
    return SastRule.CodeTls;
  return null;
}

export function inspectSast(text: string, checkSql = true): readonly SastFinding[] {
  const source = ts.createSourceFile(Development.SourceFile, text, ts.ScriptTarget.Latest, true);
  const findings: SastFinding[] = [];
  const visit = (node: ts.Node): void => {
    const rule = nodeRule(node, checkSql);
    if (rule)
      findings.push({
        line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
        rule,
      });
    ts.forEachChild(node, visit);
  };
  visit(source);
  return findings;
}

export async function sastFindings(root: string): Promise<SastReport> {
  let files = 0;
  const findings: string[] = [];
  for await (const [file, text] of ownedSources(root)) {
    files += 1;
    const checkSql = !file.startsWith(SastRule.TestFactoriesPrefix);
    findings.push(
      ...inspectSast(text, checkSql).map((entry) => sastViolation(file, entry.line, entry.rule)),
    );
  }
  return { files, findings };
}

export async function checkSast(
  root = resolve(import.meta.dir, HookFile.RepositoryRoot),
  report = console.error,
  info = console.log,
): Promise<number> {
  const result = await sastFindings(root);
  for (const finding of result.findings) report(finding);
  if (result.findings.length) return 1;
  info(sastSummary(result.files));
  return 0;
}

if (import.meta.main) process.exitCode = await checkSast();
