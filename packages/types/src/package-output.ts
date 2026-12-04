import { PackageOutputSettings } from "@titan/constants";
import { z } from "zod";

export const PackageOutputOptionsSchema = z.strictObject({
  maximum_bytes: z
    .int()
    .positive()
    .max(PackageOutputSettings.maximumAllowedBytes)
    .default(PackageOutputSettings.maximumBytes),
  timeout_ms: z
    .int()
    .positive()
    .max(PackageOutputSettings.timeoutMs)
    .default(PackageOutputSettings.timeoutMs),
});
export type PackageOutputOptions = z.input<typeof PackageOutputOptionsSchema>;
