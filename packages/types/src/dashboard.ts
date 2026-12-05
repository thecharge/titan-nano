import {
  AuthSettings,
  CatalogKinds,
  DashboardSettings,
  KnowledgeScope,
  Lifecycle,
  Limits,
  PeopleSettings,
  RunLimits,
  SettingsControl,
} from "@titan/constants";
import { z } from "zod";

export const DashboardQuerySchema = z.strictObject({
  projectId: z.uuid().optional(),
  kind: z.enum(CatalogKinds).default(CatalogKinds[1]),
  search: z.string().trim().min(1).max(Limits.title).optional(),
  after: z.uuid().optional(),
  scope: z.enum([KnowledgeScope.user, KnowledgeScope.project]).optional(),
  limit: z.coerce.number().int().positive().max(Limits.page).optional(),
  id: z.uuid().optional(),
  doc: z
    .string()
    .regex(/^[a-z0-9-]{1,80}$/)
    .optional(),
  settingsSearch: z.string().trim().max(Limits.title).optional(),
  view: z
    .enum([
      DashboardSettings.catalog,
      DashboardSettings.telemetry,
      DashboardSettings.docs,
      Lifecycle.about,
      SettingsControl.view,
      RunLimits.view,
      PeopleSettings.view,
      AuthSettings.view,
    ])
    .default(DashboardSettings.catalog),
});
export type DashboardQuery = z.infer<typeof DashboardQuerySchema>;
export const DashboardFormSchema = z.strictObject({ payload: z.string().min(1).max(262144) });
export const ReadTelemetrySchema = z.strictObject({
  signal: z.enum(DashboardSettings.signal).nullable().default(null),
  before: z
    .string()
    .regex(/^[1-9][0-9]{0,18}$/)
    .pipe(z.string().refine((value) => BigInt(value) <= 9223372036854775807n))
    .nullable()
    .default(null),
  limit: z.int().positive().max(DashboardSettings.page).default(DashboardSettings.page),
});
export const TelemetryRecordSchema = z.strictObject({
  sequence: z.string().regex(/^[1-9][0-9]*$/),
  signal: z.enum(DashboardSettings.signal),
  payload: z.record(z.string(), z.unknown()),
  time: z.string().min(1),
});
export const TelemetryRowsSchema = z.array(TelemetryRecordSchema).max(DashboardSettings.page);

export const DocumentationReceiptSchema = z.strictObject({
  id: z.string(),
  inputSha256: z.string().regex(/^[a-f0-9]{64}$/),
  outputSha256: z.string().regex(/^[a-f0-9]{64}$/),
  images: z.record(z.string(), z.string().regex(/^[a-f0-9]{64}$/)),
});
