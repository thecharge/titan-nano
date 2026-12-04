import { HarnessClient, HarnessSettings, type ProcessIo } from "@titan/constants";
import { z } from "zod";
import { SdkConfigurationSchema } from "./sdk.ts";
export const HarnessInstallSchema = z.strictObject({
  client: z.enum(HarnessClient),
  origin: SdkConfigurationSchema.shape.origin,
  project: z.string().min(1).max(4096).regex(HarnessSettings.safePath),
  profile: z.string().min(1).max(4096).regex(HarnessSettings.safePath),
});
export const HarnessModeSchema = z.strictObject({
  version: z.literal(HarnessSettings.version),
  enabled: z.boolean(),
});
export const HarnessActionSchema = z.enum([
  HarnessSettings.on,
  HarnessSettings.off,
  HarnessSettings.status,
]);
export const HarnessHookSchema = z.object({
  cwd: z.string().min(1).max(4096),
  hook_event_name: z.enum(HarnessSettings.events),
  tool_name: z.string().max(512).optional(),
});
export const HarnessObjectSchema = z.record(z.string(), z.unknown());
export const HarnessHooksSchema = z.record(z.string(), z.array(z.unknown()).max(128));
export type HarnessInstallInput = z.infer<typeof HarnessInstallSchema>;
export const HarnessFileChangeSchema = z.strictObject({
  path: z.string(),
  content: z.string(),
  previous: z.string().nullable(),
});
export type HarnessFileChange = z.infer<typeof HarnessFileChangeSchema>;

export type HarnessClientName = z.infer<typeof HarnessInstallSchema.shape.client>;

export type HarnessChild = Bun.Subprocess<
  typeof ProcessIo.Pipe,
  typeof ProcessIo.Pipe,
  typeof ProcessIo.Pipe
>;
