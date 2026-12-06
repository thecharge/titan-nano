import {
  Limits,
  ScriptExecutionLimits,
  ScriptExecutionOperations,
  ScriptExecutionStatuses,
  ScriptExecutionTools,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const ScriptExecutionStatusSchema = z.enum(ScriptExecutionStatuses);
export type ScriptExecutionStatusValue = z.infer<typeof ScriptExecutionStatusSchema>;

export const ScriptProfileSchema = z.strictObject({
  language: z.string().trim().min(1).max(Limits.title),
  executable: z.string().trim().min(1).max(Limits.title),
  available: z.boolean(),
});
export type ScriptProfile = z.infer<typeof ScriptProfileSchema>;

export const ScriptRunOutcomeSchema = z.strictObject({
  status: ScriptExecutionStatusSchema,
  exitCode: z.int().nullable(),
  stdout: z.string().max(ScriptExecutionLimits.maxOutputBytes),
  stderr: z.string().max(ScriptExecutionLimits.maxOutputBytes),
  outputSha256: z.string().regex(Text.digestPattern),
  durationMs: z.int().nonnegative(),
});
export type ScriptRunOutcome = z.infer<typeof ScriptRunOutcomeSchema>;

export const ScriptExecutionRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  actorId: z.uuid(),
  scriptId: z.uuid(),
  scriptRevision: z.int().positive(),
  language: z.string().trim().min(1).max(Limits.title),
  status: ScriptExecutionStatusSchema,
  exitCode: z.int().nullable(),
  stdout: z.string().max(ScriptExecutionLimits.maxOutputBytes),
  stderr: z.string().max(ScriptExecutionLimits.maxOutputBytes),
  inputSha256: z.string().regex(Text.digestPattern),
  outputSha256: z.string().regex(Text.digestPattern),
  durationMs: z.int().nonnegative(),
  time: z.int().nonnegative(),
});
export type ScriptExecutionRecord = z.infer<typeof ScriptExecutionRecordSchema>;

export type ScriptRunner = (
  language: string,
  code: string,
  stdinText: string,
  timeoutMs: number,
) => Promise<ScriptRunOutcome>;

export const ScriptProfilesInputSchema = z.strictObject({});
export const ScriptExecuteInputSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  scriptId: z.uuid(),
  revision: z.int().positive(),
  stdinText: z.string().max(ScriptExecutionLimits.maxInputBytes).default(Text.empty),
  timeoutMs: z
    .int()
    .positive()
    .max(ScriptExecutionLimits.maxTimeoutMs)
    .default(ScriptExecutionLimits.defaultTimeoutMs),
});
export const ScriptHistoryInputSchema = z.strictObject({
  scriptId: z.uuid().nullable().default(null),
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const ScriptProfilesResultSchema = z.strictObject({
  result: z.array(ScriptProfileSchema),
});
export const ScriptExecutionResultSchema = z.strictObject({
  result: ScriptExecutionRecordSchema,
});
export const ScriptHistoryResultSchema = z.strictObject({
  result: z.array(ScriptExecutionRecordSchema),
});
export const ScriptExecutionRowsSchema = z.array(
  z.strictObject({ record: ScriptExecutionRecordSchema }),
);
export const ScriptExecutionReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const ScriptExecutionOperationSchemas = {
  [ScriptExecutionOperations.profiles]: {
    toolName: ScriptExecutionTools[ScriptExecutionOperations.profiles],
    input: ScriptProfilesInputSchema,
    output: ScriptProfilesResultSchema,
  },
  [ScriptExecutionOperations.execute]: {
    toolName: ScriptExecutionTools[ScriptExecutionOperations.execute],
    input: ScriptExecuteInputSchema,
    output: ScriptExecutionResultSchema,
  },
  [ScriptExecutionOperations.history]: {
    toolName: ScriptExecutionTools[ScriptExecutionOperations.history],
    input: ScriptHistoryInputSchema,
    output: ScriptHistoryResultSchema,
  },
} as const;
