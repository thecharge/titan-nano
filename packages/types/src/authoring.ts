import { Authoring, CatalogKind, Limits } from "@titan/constants";
import { z } from "zod";

export const TemplateFieldSchema = z.strictObject({
  key: z.string().regex(Authoring.key),
  type: z.enum(Authoring.fieldTypes),
});
export const TemplateValueTextSchema = z.string().max(Authoring.maximumValue);
export const TemplateDefinitionSchema = z
  .strictObject({
    kind: z.literal(CatalogKind.template),
    schemaVersion: z.literal(Authoring.version),
    title: z.string().trim().min(1).max(Limits.title),
    format: z.enum(Authoring.formats),
    body: z.string().min(1).max(Limits.instructions),
    fields: z.array(TemplateFieldSchema).max(Authoring.fields),
  })
  .refine((content) => {
    const keys = new Set(content.fields.map((field) => field.key));
    const stripped = content.body.replace(Authoring.placeholder, Authoring.empty);
    return (
      keys.size === content.fields.length &&
      !stripped.includes(Authoring.open) &&
      !stripped.includes(Authoring.close) &&
      [...content.body.matchAll(Authoring.placeholder)].every((match) =>
        keys.has(match[1] ?? Authoring.empty),
      )
    );
  });
export const ScriptDefinitionSchema = z.strictObject({
  kind: z.literal(CatalogKind.script),
  schemaVersion: z.literal(Authoring.version),
  title: z.string().trim().min(1).max(Limits.title),
  instructions: z.string().trim().min(1).max(Limits.instructions),
  language: z.string().trim().min(1).max(Authoring.languageLength),
  code: z.string().min(1).max(Limits.instructions),
});
export const TemplateValuesSchema = z
  .record(
    z.string().regex(Authoring.key),
    z.union([z.string().max(Authoring.maximumValue), z.number().finite(), z.boolean()]),
  )
  .refine((values) => Object.keys(values).length <= Authoring.fields);
export const TemplateRenderSchema = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
  values: TemplateValuesSchema,
});
export const TemplateRenderedSchema = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
  format: z.enum(Authoring.formats),
  status: z.enum([Authoring.ready, Authoring.needsInput]),
  text: z.string().max(Authoring.maximumOutput),
  missing: z.array(z.string()),
  unknown: z.array(z.string()),
  invalid: z.array(z.string()),
});
export const TemplateRenderResultSchema = z.strictObject({ result: TemplateRenderedSchema });
export type TemplateDefinition = z.infer<typeof TemplateDefinitionSchema>;
export type TemplateValues = z.infer<typeof TemplateValuesSchema>;
export type TemplateRendered = z.infer<typeof TemplateRenderedSchema>;
