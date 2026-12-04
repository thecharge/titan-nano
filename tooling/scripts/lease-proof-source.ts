import { LeaseProof } from "@titan/constants";
import { LeaseProofMessages, leaseProofBinary } from "@titan/messages";
import { LeaseCheckSchema } from "@titan/types";
import ts from "typescript";

function invalid(): never {
  throw new Error(LeaseProofMessages.invalidSource);
}

function expression(node: ts.Expression, source: ts.SourceFile, depth = 0): string {
  if (depth > LeaseProof.maximumDepth) invalid();
  if (ts.isParenthesizedExpression(node)) return expression(node.expression, source, depth + 1);
  if (ts.isBinaryExpression(node)) {
    const operator = LeaseProof.operators.find(
      ([input]) => input === node.operatorToken.getText(source),
    )?.[1];
    if (!operator) invalid();
    return leaseProofBinary(
      expression(node.left, source, depth + 1),
      operator,
      expression(node.right, source, depth + 1),
    );
  }
  if (ts.isBigIntLiteral(node) && LeaseProof.integer.test(node.text)) return node.text.slice(0, -1);
  if (
    ts.isPropertyAccessExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === LeaseProof.parameter &&
    LeaseCheckSchema.keyof().options.some((field) => field === node.name.text)
  )
    return node.name.text;
  return invalid();
}

function typeImport(node: ts.Statement): boolean {
  if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier)) return false;
  const clause = node.importClause;
  const names = clause?.namedBindings;
  if (!names || !ts.isNamedImports(names)) return false;
  const name = names.elements[0];
  return (
    node.moduleSpecifier.text === LeaseProof.typePackage &&
    clause?.isTypeOnly === true &&
    clause.name === undefined &&
    names.elements.length === 1 &&
    name?.name.text === LeaseProof.inputType &&
    name.propertyName === undefined
  );
}

function checkSignature(node: ts.FunctionDeclaration): void {
  const parameter = node.parameters[0];
  if (
    node.name?.text !== LeaseProof.function ||
    node.asteriskToken ||
    node.typeParameters ||
    node.modifiers?.length !== 1 ||
    node.modifiers[0]?.kind !== ts.SyntaxKind.ExportKeyword ||
    node.type?.kind !== ts.SyntaxKind.BooleanKeyword ||
    node.parameters.length !== 1 ||
    !parameter ||
    !ts.isIdentifier(parameter.name) ||
    parameter.name.text !== LeaseProof.parameter ||
    parameter.initializer ||
    parameter.questionToken ||
    parameter.dotDotDotToken ||
    parameter.modifiers ||
    !parameter.type ||
    !ts.isTypeReferenceNode(parameter.type) ||
    !ts.isIdentifier(parameter.type.typeName) ||
    parameter.type.typeName.text !== LeaseProof.inputType ||
    parameter.type.typeArguments
  )
    invalid();
}

export function leaseProofSource(text: string, template: string): string {
  if (Buffer.byteLength(text) > LeaseProof.maximumBytes) invalid();
  const source = ts.createSourceFile(LeaseProof.source, text, ts.ScriptTarget.Latest, true);
  const [imported, declaration] = source.statements;
  if (
    source.statements.length !== 2 ||
    !imported ||
    !typeImport(imported) ||
    !declaration ||
    !ts.isFunctionDeclaration(declaration)
  )
    invalid();
  checkSignature(declaration);
  const statement = declaration.body?.statements[0];
  if (
    declaration.body?.statements.length !== 1 ||
    !statement ||
    !ts.isReturnStatement(statement) ||
    !statement.expression
  )
    invalid();
  if (
    Buffer.byteLength(template) > LeaseProof.maximumBytes ||
    template.split(LeaseProof.marker).length !== 2
  )
    throw new Error(LeaseProofMessages.invalidTemplate);
  return template.replace(LeaseProof.marker, expression(statement.expression, source));
}
