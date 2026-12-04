import { Component, Limits, ServerSettings, Text } from "@titan/constants";
import { z } from "zod";

export const ComponentEndpointSchema = z
  .string()
  .max(Component.endpointLength)
  .refine((value) => {
    if (value === Text.empty) return true;
    try {
      const url = new URL(value);
      return (
        (url.protocol === Component.https ||
          (url.protocol === Component.http && ServerSettings.localHosts.has(url.hostname))) &&
        url.username === Text.empty &&
        url.password === Text.empty &&
        url.search === Text.empty &&
        url.hash === Text.empty
      );
    } catch {
      return false;
    }
  });
export const ComponentConnectionSchema = z
  .strictObject({
    type: z.enum(Component.types),
    endpoint: ComponentEndpointSchema,
    command: z.string().trim().max(Component.commandLength),
    args: z.array(z.string().max(Component.valueLength)).max(Component.fields),
    language: z.string().trim().max(Component.languageLength),
    code: z.string().max(Limits.instructions),
    timeoutMs: z.int().positive().max(Component.maximumTimeoutMs),
    concurrency: z.int().positive().max(Component.maximumConcurrency),
  })
  .refine((source) => {
    if (source.type === Component.api || source.type === Component.mcpHttp)
      return (
        source.endpoint.length > 0 &&
        !source.command &&
        !source.args.length &&
        !source.language &&
        !source.code
      );
    if (source.type === Component.mcpStdio)
      return source.command.length > 0 && !source.endpoint && !source.language && !source.code;
    return (
      source.language.length > 0 &&
      source.code.trim().length > 0 &&
      !source.endpoint &&
      !source.command &&
      !source.args.length
    );
  });
export const ComponentSettingSchema = z
  .strictObject({
    key: z.string().regex(Text.keyPattern),
    value: z.string().max(Component.valueLength),
    secretRef: z.uuid().nullable(),
  })
  .refine((entry) => entry.secretRef === null || entry.value === Text.empty);
export const ComponentSettingsSchema = z
  .array(ComponentSettingSchema)
  .max(Component.fields)
  .refine((entries) => new Set(entries.map((entry) => entry.key)).size === entries.length);
export const ComponentRouteSchema = z.strictObject({
  key: z.string().regex(Text.keyPattern),
  target: z.string().trim().min(1).max(Limits.title),
  description: z.string().trim().min(1).max(Component.valueLength),
});
export const ComponentDefinitionSchema = z.strictObject({
  kind: z.literal(Component.kind),
  schemaVersion: z.literal(Component.version),
  title: z.string().trim().min(1).max(Limits.title),
  instructions: z.string().trim().min(1).max(Limits.instructions),
  connection: ComponentConnectionSchema,
  settings: ComponentSettingsSchema,
  routes: z
    .array(ComponentRouteSchema)
    .max(Component.fields)
    .refine((entries) => new Set(entries.map((entry) => entry.key)).size === entries.length),
});
export type ComponentConnection = z.infer<typeof ComponentConnectionSchema>;
export type ComponentDefinition = z.infer<typeof ComponentDefinitionSchema>;
