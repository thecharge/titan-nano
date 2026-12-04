import { OfflineSelectionLimit } from "@titan/constants";
import { z } from "zod";

export const OfflineSelectionLimitsSchema = z.strictObject({
  max_arguments: z
    .int()
    .positive()
    .max(OfflineSelectionLimit.Arguments)
    .default(OfflineSelectionLimit.Arguments),
  max_files: z
    .int()
    .positive()
    .max(OfflineSelectionLimit.Files)
    .default(OfflineSelectionLimit.Files),
  max_entries: z
    .int()
    .positive()
    .max(OfflineSelectionLimit.Entries)
    .default(OfflineSelectionLimit.Entries),
});
export type OfflineSelectionLimitsInput = z.input<typeof OfflineSelectionLimitsSchema>;
export type OfflineSelectionLimits = z.infer<typeof OfflineSelectionLimitsSchema>;
export const OfflineTestArgumentsSchema = z
  .array(z.string().min(1).max(OfflineSelectionLimit.PathCharacters))
  .max(OfflineSelectionLimit.Arguments);
