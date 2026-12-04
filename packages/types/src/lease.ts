import { LeaseProof } from "@titan/constants";
import { z } from "zod";

export const LeaseCheckSchema = z.strictObject({
  running: z.boolean(),
  actor: z.string(),
  caller: z.string(),
  session: z.string(),
  expectedSession: z.string(),
  token: z.string(),
  expectedToken: z.string(),
  expiresAt: z.bigint(),
  now: z.bigint(),
  startedAt: z.bigint(),
  maximumRuntime: z.bigint(),
});
export type LeaseCheck = z.infer<typeof LeaseCheckSchema>;

export const LeaseProofArgumentsSchema = z.union([
  z.tuple([]),
  z.tuple([z.literal(LeaseProof.toolArgument), z.string().min(1)]),
]);
export const LeaseToolFilesSchema = z
  .array(z.tuple([z.string().min(1), z.string().regex(/^[a-f0-9]{64}$/)]))
  .min(1)
  .max(LeaseProof.toolFiles);
export type LeaseToolFiles = z.infer<typeof LeaseToolFilesSchema>;

export const LeaseToolWalkSchema = z.strictObject({
  entries: z.number().int().nonnegative(),
  directories: z.number().int().nonnegative(),
  bytes: z.number().int().nonnegative(),
});
export type LeaseToolWalk = z.infer<typeof LeaseToolWalkSchema>;
export const LeaseImplementationSchema = z.object({
  acceptLease: z.function({ input: [LeaseCheckSchema], output: z.boolean() }),
});
export const LeaseProofExecutionSchema = z.strictObject({
  code: z.number().int(),
  output: z.string().max(LeaseProof.outputBytes),
});
export const LeaseProofCaseSchema = z.strictObject({
  id: z.string().min(1),
  sourceHash: z.string().regex(/^[a-f0-9]{64}$/),
  translated: z.string().max(LeaseProof.maximumBytes * 2),
  execution: LeaseProofExecutionSchema,
  witness: z.string().min(1).max(LeaseProof.maximumBytes),
});
export const LeaseProofReportSchema = z.strictObject({
  version: z.literal(LeaseProof.version),
  sourceHash: z.string().regex(/^[a-f0-9]{64}$/),
  templateHash: z.string().regex(/^[a-f0-9]{64}$/),
  translatorHash: z.string().regex(/^[a-f0-9]{64}$/),
  runnerHash: z.string().regex(/^[a-f0-9]{64}$/),
  toolHash: z.string().regex(/^[a-f0-9]{64}$/),
  toolManifest: z.literal(LeaseProof.toolManifest),
  checkedFiles: LeaseToolFilesSchema,
  runtimeHash: z.string().regex(/^[a-f0-9]{64}$/),
  translated: z.string().max(LeaseProof.maximumBytes * 2),
  baseline: LeaseProofExecutionSchema,
  audit: LeaseProofExecutionSchema,
  mutants: z.array(LeaseProofCaseSchema).length(LeaseProof.mutants.length),
  limits: z.array(z.string().min(1)).min(1),
});
export type LeaseProofCase = z.infer<typeof LeaseProofCaseSchema>;
