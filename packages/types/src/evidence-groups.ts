import { EvidenceGroupLimit } from "@titan/constants";
import { z } from "zod";
import { Sha256Schema } from "./hash.ts";

export const EvidenceOriginSchema = z.string().min(1).max(EvidenceGroupLimit.Identity);
export const EvidenceSourceSchema = z.strictObject({
  id: EvidenceOriginSchema,
  digest: Sha256Schema,
  origins: z.array(EvidenceOriginSchema).min(1).max(EvidenceGroupLimit.Origins),
  eligible: z.boolean(),
});
export type EvidenceSource = z.infer<typeof EvidenceSourceSchema>;
export const EvidenceGroupingSchema = z
  .array(EvidenceSourceSchema)
  .max(EvidenceGroupLimit.Sources)
  .refine((sources) => new Set(sources.map((source) => source.id)).size === sources.length);
export type EvidenceGrouping = z.infer<typeof EvidenceGroupingSchema>;
export const EvidenceGroupSchema = z.strictObject({
  sources: z.array(EvidenceOriginSchema).min(1).max(EvidenceGroupLimit.Sources),
  eligible: z.array(EvidenceOriginSchema).min(1).max(EvidenceGroupLimit.Sources),
});
export type EvidenceGroup = z.infer<typeof EvidenceGroupSchema>;
