import { McpClient } from "@titan/constants";
import { z } from "zod";
import { SdkConfigurationSchema } from "./sdk.ts";

export const McpClientSetupSchema = z.strictObject({
  client: z.enum(McpClient),
  origin: SdkConfigurationSchema.shape.origin,
});
export type McpClientSetupInput = z.input<typeof McpClientSetupSchema>;
export type McpClientName = z.infer<typeof McpClientSetupSchema.shape.client>;
