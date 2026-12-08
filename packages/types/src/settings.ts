import {
  FeatureControl,
  type FeatureFields,
  IntegrationProfiles,
  SettingsControl,
  SettingsDefaults,
  SettingsFields,
} from "@titan/constants";
import { z } from "zod";

export const FeatureValuesSchema = z.strictObject({
  catalogWritesEnabled: z.boolean().default(SettingsDefaults.catalogWritesEnabled),
  skillDiscoveryEnabled: z.boolean().default(SettingsDefaults.skillDiscoveryEnabled),
  eventsEnabled: z.boolean().default(SettingsDefaults.eventsEnabled),
});
export const SettingsValuesSchema = z
  .strictObject({
    dashboardPageSize: z
      .int()
      .min(1)
      .max(100)
      .meta({ default: SettingsDefaults.dashboardPageSize }),
    eventPollMs: z.int().min(250).max(10000).meta({ default: SettingsDefaults.eventPollMs }),
    eventMaxStreams: z.int().min(1).max(64).meta({ default: SettingsDefaults.eventMaxStreams }),
    requestLimit: z.int().min(1).max(100000).default(SettingsDefaults.requestLimit),
    requestWindowMs: z.int().min(1000).max(60000).default(SettingsDefaults.requestWindowMs),
  })
  .extend(FeatureValuesSchema.shape);
export const SettingsInputValuesSchema = SettingsValuesSchema.extend({
  requestLimit: z.int().min(1).max(100000).optional(),
  requestWindowMs: z.int().min(1000).max(60000).optional(),
  catalogWritesEnabled: z.boolean().optional(),
  skillDiscoveryEnabled: z.boolean().optional(),
  eventsEnabled: z.boolean().optional(),
});
export type SettingsInputValues = z.infer<typeof SettingsInputValuesSchema>;
export const SettingsReadSchema = z.strictObject({});
export const SettingsChangeSchema = z.strictObject({
  expectedRevision: z.int().nonnegative(),
  values: SettingsInputValuesSchema,
});
export const SettingsUpdateSchema = SettingsChangeSchema.extend({
  requestKey: z.string().min(1).max(128),
});
export const SettingsDashboardFormSchema = z.strictObject({
  expectedRevision: z.coerce.number().int().nonnegative(),
  requestKey: z.string().min(1).max(128),
  dashboardPageSize: z.coerce.number().int(),
  eventPollMs: z.coerce.number().int(),
  eventMaxStreams: z.coerce.number().int(),
  requestLimit: z.coerce.number().int().optional(),
  requestWindowMs: z.coerce.number().int().optional(),
  catalogWritesEnabled: z.enum([FeatureControl.on, FeatureControl.off]).optional(),
  skillDiscoveryEnabled: z.enum([FeatureControl.on, FeatureControl.off]).optional(),
  eventsEnabled: z.enum([FeatureControl.on, FeatureControl.off]).optional(),
});
export const SettingsHistoryInputSchema = z.strictObject({
  before: z.int().positive().nullable().default(null),
  limit: z
    .int()
    .positive()
    .max(SettingsControl.maximumHistory)
    .default(SettingsControl.maximumHistory),
});
export const SettingsStateSchema = z.strictObject({
  revision: z.int().nonnegative(),
  values: SettingsValuesSchema,
});
export const SettingsControlSchema = z.strictObject({
  key: z.enum(SettingsFields),
  minimum: z.int(),
  maximum: z.int(),
  default: z.int(),
});
export const SettingsProfileSchema = z.strictObject({
  id: z.enum(IntegrationProfiles),
  status: z.literal(SettingsControl.pending),
});
export const SettingsReadResultSchema = z.strictObject({
  result: SettingsStateSchema.extend({
    scope: z.literal(SettingsControl.workspace),
    controls: z.array(SettingsControlSchema).max(SettingsControl.maximumChanges),
    integrations: z.array(SettingsProfileSchema).length(IntegrationProfiles.length),
  }),
});
export const SettingsChangeResultSchema = z.strictObject({
  result: SettingsStateSchema.extend({
    changed: z.array(z.string()).max(SettingsControl.maximumChanges),
  }),
});
export const SettingsHistoryRowSchema = z.strictObject({
  revision: z.int().positive(),
  authorId: z.uuid(),
  time: z.string(),
  values: SettingsValuesSchema,
});
export const SettingsHistoryRowsSchema = z
  .array(SettingsHistoryRowSchema)
  .max(SettingsControl.maximumHistory);
export const SettingsHistoryResultSchema = z.strictObject({ result: SettingsHistoryRowsSchema });
export const SettingsStateRowsSchema = z.array(SettingsStateSchema).max(1);
export const SettingsReplayRowsSchema = z
  .array(
    SettingsStateSchema.extend({
      digest: z.string(),
      changed: z.array(z.string()).max(SettingsControl.maximumChanges),
    }),
  )
  .max(1);
export type SettingsValues = z.infer<typeof SettingsValuesSchema>;
export type SettingsState = z.infer<typeof SettingsStateSchema>;
export type SettingsReadResult = z.infer<typeof SettingsReadResultSchema>;

export type FeatureKey = keyof typeof FeatureFields;
export const JsonColumnSchema = z.strictObject({ data: z.unknown() });
export type JsonColumn = z.infer<typeof JsonColumnSchema>;
