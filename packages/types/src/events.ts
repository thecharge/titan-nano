import {
  CatalogAction,
  EventSettings,
  PeopleOperations,
  ProjectOperations,
  RunOperations,
} from "@titan/constants";
import { z } from "zod";

export const EventCursorSchema = z
  .string()
  .regex(EventSettings.cursorPattern)
  .refine(
    (value) =>
      EventSettings.cursorPattern.test(value) && BigInt(value) <= EventSettings.maximumCursor,
  );
export const ReadEventsSchema = z.strictObject({
  after: EventCursorSchema.default(EventSettings.initialCursor),
  limit: z.int().positive().max(EventSettings.maximumPage).default(EventSettings.maximumPage),
});
export const CatalogEventSchema = z.strictObject({
  sequence: EventCursorSchema,
  workspaceId: z.uuid(),
  authorId: z.uuid(),
  action: z.enum([
    CatalogAction.create,
    CatalogAction.update,
    CatalogAction.delete,
    PeopleOperations.update,
    ...Object.values(ProjectOperations),
    ...Object.values(RunOperations),
  ]),
  entryId: z.uuid(),
  revision: z.int().positive(),
});
export const EventPageSchema = z.strictObject({
  events: z.array(CatalogEventSchema).max(EventSettings.maximumPage),
  cursor: EventCursorSchema,
});
export const EventRowsSchema = z.array(z.strictObject({ page: EventPageSchema })).length(1);
export const EventResultSchema = z.strictObject({ result: EventPageSchema });
export type CatalogEvent = z.infer<typeof CatalogEventSchema>;
export type EventPage = z.infer<typeof EventPageSchema>;
export type ReadEventsInput = z.input<typeof ReadEventsSchema>;

export const EventStreamBodySchema = z.string();
