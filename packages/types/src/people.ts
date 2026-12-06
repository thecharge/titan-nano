import { AccessRoles, Limits, PeopleSettings, SdkSettings, ServerSettings } from "@titan/constants";
import { z } from "zod";
import { ReadEventsSchema } from "./events.ts";

export const IdentityIssuerSchema = z
  .url()
  .max(PeopleSettings.issuerLength)
  .refine((value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return (
      (url.protocol === SdkSettings.secureProtocol ||
        (url.protocol === SdkSettings.localProtocol &&
          ServerSettings.localHosts.has(url.hostname))) &&
      url.username === PeopleSettings.empty &&
      url.password === PeopleSettings.empty &&
      url.search === PeopleSettings.empty &&
      url.hash === PeopleSettings.empty
    );
  });
export const SubjectBindingSchema = z.strictObject({
  issuer: IdentityIssuerSchema,
  subject: z.string().min(1).max(PeopleSettings.subjectLength),
});
export const SubjectBindingsSchema = z
  .array(SubjectBindingSchema)
  .max(PeopleSettings.bindings)
  .refine(
    (bindings) =>
      new Set(bindings.map((binding) => JSON.stringify([binding.issuer, binding.subject]))).size ===
      bindings.length,
  );
export const PersonSchema = z.strictObject({
  workspaceId: z.uuid(),
  identityId: z.uuid(),
  revision: z.int().nonnegative(),
  name: z.string().trim().min(1).max(PeopleSettings.nameLength),
  role: z.enum(AccessRoles),
  active: z.boolean(),
  bindings: SubjectBindingsSchema,
});
export const PersonReadSchema = z.strictObject({ identityId: z.uuid() });
export const PeopleListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const PersonUpdateSchema = PersonSchema.omit({ workspaceId: true, revision: true }).extend({
  expectedRevision: z.int().nonnegative(),
  requestKey: z.string().min(1).max(Limits.requestKey),
});
export const PersonHistorySchema = PersonReadSchema.extend({
  before: z.int().positive().nullable().default(null),
  limit: z.int().positive().max(PeopleSettings.history).default(PeopleSettings.history),
});
export const PersonRowsSchema = z.array(z.strictObject({ record: PersonSchema }));
export const PersonIdsSchema = z.array(z.strictObject({ identityId: z.uuid() }));
export const PersonReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: PersonSchema }),
);
export const PersonResultSchema = z.strictObject({ result: PersonSchema });
export const PeopleResultSchema = z.strictObject({
  result: z.array(PersonSchema).max(PeopleSettings.history),
});
export const PeopleEventsSchema = ReadEventsSchema.extend({
  topic: z.literal(PeopleSettings.topic),
});
export type Person = z.infer<typeof PersonSchema>;
export type SubjectBinding = z.infer<typeof SubjectBindingSchema>;
export type PersonUpdate = z.infer<typeof PersonUpdateSchema>;

export const PersonDashboardFormSchema = PersonUpdateSchema.omit({
  active: true,
  bindings: true,
  expectedRevision: true,
}).extend({
  active: z.enum([PeopleSettings.active, PeopleSettings.inactive]),
  bindings: z.string().min(2).max(PeopleSettings.bindingsBytes),
  expectedRevision: z.coerce.number().int().nonnegative(),
});
