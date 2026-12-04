import {
  ActiveRunStates,
  ClosedRunStates,
  Limits,
  RunLimits,
  RunState,
  StepState,
} from "@titan/constants";
import { z } from "zod";
import { CatalogRecordSchema, PinnedReferenceSchema } from "./catalog.ts";
import { ReadEventsSchema } from "./events.ts";
import type { PeopleEventsSchema } from "./people.ts";
export const RunReadSchema = z.strictObject({ id: z.uuid() });
export const RunListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  state: z.enum(RunState).nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const RunStartSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  workflow: PinnedReferenceSchema,
  participants: z.array(z.uuid()).max(RunLimits.participants).default([]),
  brief: z.string().trim().min(1).max(Limits.instructions),
});
export const RunChangeSchema = RunReadSchema.extend({
  requestKey: z.string().min(1).max(Limits.requestKey),
  expectedRevision: z.int().positive(),
});
export const RunClaimSchema = RunChangeSchema.extend({
  step: z.string().min(1).max(Limits.title),
  sessionId: z.uuid(),
  harness: z.string().trim().min(1).max(Limits.title),
  leaseSeconds: z
    .int()
    .positive()
    .max(RunLimits.maximumLeaseSeconds)
    .default(RunLimits.leaseSeconds),
});
export const RunOwnerSchema = RunChangeSchema.extend({
  step: z.string().min(1).max(Limits.title),
  sessionId: z.uuid(),
  token: z.uuid(),
});
export type RunOwner = z.infer<typeof RunOwnerSchema>;
export const RunRenewSchema = RunOwnerSchema.extend({
  leaseSeconds: RunClaimSchema.shape.leaseSeconds,
});
export const RunFinishSchema = RunOwnerSchema.extend({
  success: z.boolean(),
  output: z.string().trim().min(1).max(RunLimits.output),
});
export const RunStepSchema = z.strictObject({
  key: z.string(),
  after: z.array(z.string()).max(RunLimits.steps),
  skill: CatalogRecordSchema,
  persona: CatalogRecordSchema.nullable(),
  state: z.enum(StepState),
  attempts: z.int().nonnegative().max(RunLimits.attempts),
  actorId: z.uuid().nullable(),
  sessionId: z.uuid().nullable(),
  harness: z.string().nullable(),
  token: z.uuid().nullable(),
  expiresAt: z.int().nonnegative().nullable(),
  output: z.string().max(RunLimits.output).nullable(),
});
const RunRecordFieldsSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  workflow: CatalogRecordSchema,
  inputs: z.array(CatalogRecordSchema).max(RunLimits.inputs),
  participants: z.array(z.uuid()).max(RunLimits.participants),
  brief: z.string(),
  state: z.enum(RunState),
  steps: z.array(RunStepSchema).max(RunLimits.steps),
  history: z
    .array(
      z.strictObject({
        revision: z.int().positive(),
        actorId: z.uuid(),
        action: z.string(),
        step: z.string().nullable(),
        time: z.int().nonnegative(),
        output: z.string().max(RunLimits.output).nullable(),
        sessionId: z.uuid().nullable(),
        attempt: z.int().nonnegative().max(RunLimits.attempts),
      }),
    )
    .max(RunLimits.events + RunLimits.finalEvents),
});
export const RunRecordSchema = z.union([
  RunRecordFieldsSchema.extend({
    state: z.enum(ActiveRunStates),
    history: RunRecordFieldsSchema.shape.history.max(RunLimits.events),
  }),
  RunRecordFieldsSchema.extend({ state: z.enum(ClosedRunStates) }),
]);
export const RunResultSchema = z.strictObject({ result: RunRecordSchema });
export const RunListResultSchema = z.strictObject({
  result: z.array(RunRecordSchema).max(Limits.page),
});
export const RunRowsSchema = z.array(z.strictObject({ record: RunRecordSchema }));
export const RunReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: RunRecordSchema }),
);
export const RunCapacitySchema = z.array(z.strictObject({ count: z.int().nonnegative() }));
export type RunRecord = z.infer<typeof RunRecordSchema>;
export type RunStep = z.infer<typeof RunStepSchema>;
export type RunChange = z.infer<typeof RunChangeSchema>;

export const RunEventsSchema = ReadEventsSchema.extend({ id: z.uuid() });
export type EventStreamInput =
  | z.input<typeof ReadEventsSchema>
  | z.input<typeof RunEventsSchema>
  | z.input<typeof PeopleEventsSchema>;
