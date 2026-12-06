import { ContainerSettings, Lifecycle, ServerSettings } from "@titan/constants";
import { z } from "zod";
export const AboutInputSchema = z.strictObject({});
export const HealthCheckSchema = z.strictObject({
  status: z.enum([Lifecycle.running, Lifecycle.failed, Lifecycle.notChecked]),
  message: z.string().min(1),
});
export const AboutSchema = z.strictObject({
  name: z.literal(ServerSettings.name),
  version: z.string().min(1),
  dashboardUrl: z.url(),
  mcpUrl: z.url(),
  status: z.enum([Lifecycle.running, Lifecycle.failed]),
  checks: z.strictObject({ database: HealthCheckSchema, activity: HealthCheckSchema }),
  limits: z.string().min(1),
});
export const AboutResultSchema = z.strictObject({ result: AboutSchema });
export const SavedInstallationSchema = z.strictObject({
  version: z.literal(1),
  installationId: z.uuid(),
  databaseUrl: z
    .url()
    .refine(
      (value) =>
        URL.canParse(value) && ServerSettings.postgresProtocols.has(new URL(value).protocol),
    ),
  workspaceId: z.uuid(),
  identityId: z.uuid(),
  workspaceName: z.string().min(1).max(160),
  port: z.int().positive().max(65535),
  databasePort: z.int().positive().max(65535),
  engine: z.enum(ContainerSettings.engines),
  managedDatabase: z.boolean(),
});
export type SavedInstallation = z.infer<typeof SavedInstallationSchema>;
export const ContainerLabelsSchema = z.record(z.string(), z.string());
export const DoctorSchema = z.strictObject({
  status: z.enum([Lifecycle.running, Lifecycle.failed]),
  message: z.string(),
  about: AboutSchema.optional(),
  database: HealthCheckSchema.optional(),
});

export const BootstrapEnvironmentSchema = z.strictObject({
  databaseUrl: z
    .url()
    .refine(
      (value) =>
        URL.canParse(value) && ServerSettings.postgresProtocols.has(new URL(value).protocol),
    )
    .optional(),
  port: z.coerce.number().int().positive().max(65535),
  databasePort: z.coerce.number().int().positive().max(65535),
  engine: z.enum(ContainerSettings.engines),
});

export type ServerStop = Pick<ReturnType<typeof Bun.serve>, typeof ServerSettings.stopMethod>;
