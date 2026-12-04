import { z } from "zod";

export const AdmissionRowsSchema = z
  .array(z.strictObject({ retryAfterSeconds: z.int().positive() }))
  .max(1);
export const AdmissionRetryRowsSchema = z.tuple([AdmissionRowsSchema.element]);
