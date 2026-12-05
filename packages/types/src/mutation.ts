import { type AllMutationTargets, MutationGroup, MutationSettings, Text } from "@titan/constants";
import { z } from "zod";
export type MutationTarget = (typeof AllMutationTargets)[number];
export const MutationGroupSchema = z.enum(MutationGroup);
export type MutationGroupName = z.infer<typeof MutationGroupSchema>;
export const MutationSelectionSchema = z.array(MutationGroupSchema).max(1);
export const MutationReportSchema = z.strictObject({
  scope: z.string().min(1).max(MutationSettings.pathLength),
  sourceHash: z.string().regex(Text.digestPattern),
  baselineHash: z.string().regex(Text.digestPattern),
  baseline: z.literal(MutationSettings.pass),
  mutants: z
    .array(
      z.strictObject({
        id: z.string().regex(Text.keyPattern),
        status: z.enum([MutationSettings.killed, MutationSettings.survived]),
      }),
    )
    .min(1)
    .max(MutationSettings.maximumMutants),
});
