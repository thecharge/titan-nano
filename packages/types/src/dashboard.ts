import {
  AdapterLimits,
  ArtifactDashboard,
  AuthSettings,
  AutomationLimits,
  CampaignLimits,
  CatalogKinds,
  DashboardSettings,
  ExecutorLimits,
  IngestionLimits,
  KnowledgeScope,
  Lifecycle,
  Limits,
  OrgLimits,
  PeopleSettings,
  ProjectSettings,
  ReliabilityLimits,
  RunLimits,
  SettingsControl,
  SpaceLimits,
  SpecLimits,
  SteeringLimits,
} from "@titan/constants";
import { z } from "zod";

export const DashboardQuerySchema = z.strictObject({
  rootId: z.uuid().optional(),
  rootAfter: z.uuid().optional(),
  revision: z.coerce.number().int().positive().optional(),
  projectId: z.uuid().optional(),
  projectActive: z.enum(ProjectSettings.booleanValues).optional(),
  memberAfter: z.uuid().optional(),
  memberSearch: z.string().trim().max(PeopleSettings.nameLength).optional(),
  contextId: z.uuid().optional(),
  contextAfter: z.uuid().optional(),
  contextBefore: z.coerce.number().int().positive().optional(),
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
      ArtifactDashboard.view,
      DashboardSettings.overview,
      DashboardSettings.catalog,
      DashboardSettings.telemetry,
      DashboardSettings.docs,
      Lifecycle.about,
      SettingsControl.view,
      RunLimits.view,
      CampaignLimits.view,
      SpecLimits.view,
      SpaceLimits.view,
      IngestionLimits.view,
      SteeringLimits.view,
      AutomationLimits.view,
      ExecutorLimits.view,
      ReliabilityLimits.view,
      AdapterLimits.view,
      OrgLimits.view,
      PeopleSettings.view,
      AuthSettings.view,
      ProjectSettings.view,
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
