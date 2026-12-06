import { basename, resolve } from "node:path";
import { Development, HookFile, OwnedSource, StructureLimits } from "@titan/constants";
import { QualityMessages, qualityFinding, qualityLocation } from "@titan/messages";
import ts from "typescript";
import { ownedSources } from "./owned-sources.ts";

function control(node: ts.Node): boolean {
  return (
    ts.isIfStatement(node) ||
    ts.isIterationStatement(node, false) ||
    ts.isSwitchStatement(node) ||
    ts.isTryStatement(node)
  );
}

function namedDeclaration(node: ts.Node): boolean {
  if (
    (ts.isFunctionDeclaration(node) ||
      ts.isMethodDeclaration(node) ||
      ts.isGetAccessor(node) ||
      ts.isSetAccessor(node)) &&
    node.name &&
    ts.isIdentifier(node.name)
  )
    return !StructureLimits.functionName.test(node.name.text);
  if (
    ts.isVariableDeclaration(node) &&
    ts.isIdentifier(node.name) &&
    node.initializer &&
    (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer))
  )
    return !StructureLimits.functionName.test(node.name.text);
  if (
    (ts.isClassDeclaration(node) ||
      ts.isTypeAliasDeclaration(node) ||
      ts.isInterfaceDeclaration(node)) &&
    node.name
  )
    return !StructureLimits.typeName.test(node.name.text);
  return false;
}

function inspectNode(
  node: ts.Node,
  source: ts.SourceFile,
  depth: number,
  findings: string[],
): void {
  const callback = ts.isFunctionLike(node) && ts.isCallExpression(node.parent);
  const inherited = ts.isFunctionLike(node) && !callback ? 0 : depth;
  const elseIf =
    ts.isIfStatement(node) && ts.isIfStatement(node.parent) && node.parent.elseStatement === node;
  const current = inherited + (control(node) && !elseIf ? 1 : 0);
  const location = qualityLocation(
    source.fileName,
    source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
  );
  if (current === StructureLimits.depth + 1 && current > inherited)
    findings.push(qualityFinding(location, QualityMessages.depth));
  if (namedDeclaration(node)) findings.push(qualityFinding(location, QualityMessages.name));
  if (findings.length > StructureLimits.findings) throw new RangeError(QualityMessages.limit);
  ts.forEachChild(node, (child) => inspectNode(child, source, current, findings));
}

export function structureFindings(text: string, file: string = Development.SourceFile): string[] {
  if (Buffer.byteLength(text) > OwnedSource.MaximumSourceBytes)
    throw new RangeError(QualityMessages.limit);
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const findings: string[] = [];
  if (!StructureLimits.fileName.test(basename(file)))
    findings.push(qualityFinding(file, QualityMessages.file));
  inspectNode(source, source, 0, findings);
  return findings;
}

export async function checkStructure(
  root = resolve(import.meta.dir, HookFile.RepositoryRoot),
): Promise<number> {
  let failures = 0;
  for await (const [file, text] of ownedSources(root)) {
    const findings = structureFindings(text, file);
    for (const finding of findings) console.error(finding);
    failures += findings.length;
  }
  return failures ? 1 : 0;
}

if (import.meta.main) process.exitCode = await checkStructure();
