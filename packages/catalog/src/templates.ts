import { Authoring, CatalogKind, ErrorCode } from "@titan/constants";
import { AuthoringMessages, CatalogMessages } from "@titan/messages";
import {
  type CatalogRecord,
  type TemplateDefinition,
  TemplateRenderedSchema,
  TemplateRenderSchema,
  type TemplateValues,
} from "@titan/types";
import { CatalogError } from "./validation.ts";

export function renderTemplate(record: CatalogRecord, input: unknown) {
  const request = TemplateRenderSchema.parse(input);
  if (record.content.kind !== CatalogKind.template)
    throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
  const fields = record.content.fields;
  const keys = new Set(fields.map((field) => field.key));
  const missing = fields
    .filter((field) => !Object.hasOwn(request.values, field.key))
    .map((field) => field.key);
  const unknown = Object.keys(request.values).filter((key) => !keys.has(key));
  const invalid = fields
    .filter(
      (field) =>
        Object.hasOwn(request.values, field.key) && typeof request.values[field.key] !== field.type,
    )
    .map((field) => field.key);
  const ready = missing.length + unknown.length + invalid.length === 0;
  return TemplateRenderedSchema.parse({
    id: record.id,
    revision: record.revision,
    format: record.content.format,
    status: ready ? Authoring.ready : Authoring.needsInput,
    text: ready ? substitute(record.content, request.values) : Authoring.empty,
    missing,
    unknown,
    invalid,
  });
}

function substitute(template: TemplateDefinition, values: TemplateValues): string {
  let output: string = Authoring.empty;
  let after = 0;
  let bytes = 0;
  for (const match of template.body.matchAll(Authoring.placeholder)) {
    const piece =
      template.body.slice(after, match.index) +
      escapedValue(String(values[match[1] ?? Authoring.empty]), template.format);
    bytes += Buffer.byteLength(piece);
    if (bytes > Authoring.maximumOutput)
      throw new CatalogError(ErrorCode.invalid, AuthoringMessages.limit);
    output += piece;
    after = match.index + match[0].length;
  }
  const tail = template.body.slice(after);
  if (bytes + Buffer.byteLength(tail) > Authoring.maximumOutput)
    throw new CatalogError(ErrorCode.invalid, AuthoringMessages.limit);
  return output + tail;
}

function escapedValue(value: string, format: string): string {
  if (format === Authoring.email) return value;
  const delimiter = Object.entries(Authoring.delimiters).find(([name]) => name === format)?.[1];
  if (delimiter)
    return value.includes(delimiter) ||
      value.includes(Authoring.quote) ||
      Authoring.newlines.test(value)
      ? Authoring.quote +
          value.replaceAll(Authoring.quote, Authoring.doubledQuote) +
          Authoring.quote
      : value;
  const text = value.replace(
    Authoring.htmlSymbols,
    (symbol) =>
      Object.entries(Authoring.htmlEscapes).find(([key]) => key === symbol)?.[1] ?? symbol,
  );
  return format === Authoring.slack
    ? text
    : text.replace(Authoring.markdownSymbols, (symbol) => Authoring.slash + symbol);
}
