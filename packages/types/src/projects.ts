import {
  AccessRole,
  AccessRoles,
  Limits,
  PeopleSettings,
  ProjectOperations,
  ProjectSettings,
  ProjectTools,
  Text,
} from "@titan/constants";
import { z } from "zod";
import { EventResultSchema, ReadEventsSchema } from "./events.ts";
import { AboutInputSchema } from "./lifecycle.ts";

export const ProjectMemberSchema = z.strictObject({
  identityId: z.uuid(),
  role: z.enum(AccessRoles),
});
export const ProjectContextIdSchema = z.uuid().default(ProjectSettings.defaultContext);
export const ProjectMembersSchema = z
  .array(ProjectMemberSchema)
  .max(ProjectSettings.members)
  .refine((members) => new Set(members.map((member) => member.identityId)).size === members.length)
  .refine((members) => members.some((member) => member.role === AccessRole.owner));
export const ProjectSchema = z.strictObject({
  workspaceId: z.uuid(),
  id: z.uuid(),
  revision: z.int().positive(),
  createdBy: z.uuid(),
  name: z.string().trim().min(1).max(ProjectSettings.nameLength),
  description: z.string().max(ProjectSettings.descriptionLength),
  active: z.boolean(),
  members: ProjectMembersSchema,
});
export const ProjectCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  name: ProjectSchema.shape.name,
  description: ProjectSchema.shape.description.default(Text.empty),
});
export const ProjectReadSchema = z.strictObject({ id: z.uuid() });
export const ProjectUpdateSchema = ProjectSchema.omit({
  workspaceId: true,
  revision: true,
  createdBy: true,
}).extend({
  requestKey: z.string().min(1).max(Limits.requestKey),
  expectedRevision: z.int().positive(),
});
export const ProjectListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  active: z.boolean().nullable().default(null),
  search: z.string().max(ProjectSettings.nameLength).default(Text.empty),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const ProjectHistorySchema = ProjectReadSchema.extend({
  before: z.int().positive().nullable().default(null),
  limit: z.int().positive().max(ProjectSettings.history).default(ProjectSettings.history),
});
export const ProjectPersonSchema = z.strictObject({
  identityId: z.uuid(),
  name: z.string().min(1).max(PeopleSettings.nameLength),
  role: z.enum(AccessRoles),
  active: z.boolean(),
});
export const ProjectPeopleSchema = ProjectReadSchema.extend({
  after: z.uuid().nullable().default(null),
  search: z.string().max(PeopleSettings.nameLength).default(Text.empty),
  limit: z.int().positive().max(ProjectSettings.members).default(ProjectSettings.members),
});
export const ProjectPeopleRowsSchema = z.array(z.strictObject({ record: ProjectPersonSchema }));
export const ProjectPeopleResultSchema = z.strictObject({
  result: z.array(ProjectPersonSchema).max(ProjectSettings.members),
});
export type ProjectPerson = z.infer<typeof ProjectPersonSchema>;

export const ProjectSelectionSchema = z.strictObject({
  workspaceId: z.uuid(),
  identityId: z.uuid(),
  contextId: z.uuid(),
  revision: z.int().nonnegative(),
  projectId: z.uuid().nullable(),
  active: z.boolean(),
});
export const ProjectSelectSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  expectedRevision: z.int().nonnegative(),
  projectId: z.uuid().nullable(),
});
export const ProjectReleaseSchema = ProjectSelectSchema.omit({ projectId: true });
export const ProjectContextRequestSchema = ProjectSelectSchema.extend({ contextId: z.uuid() });
export const ProjectContextsSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const ProjectContextHistorySchema = z.strictObject({
  contextId: z.uuid(),
  before: z.int().positive().nullable().default(null),
  limit: z.int().positive().max(ProjectSettings.history).default(ProjectSettings.history),
});
export const ProjectRowsSchema = z.array(z.strictObject({ record: ProjectSchema }));
export const ProjectSelectionRowsSchema = z.array(
  z.strictObject({ record: ProjectSelectionSchema }),
);
export const ProjectRequestRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: ProjectSchema }),
);
export const ProjectSelectionRequestRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: ProjectSelectionSchema }),
);
export const ProjectCountRowsSchema = z.array(z.strictObject({ count: z.int().nonnegative() }));
export const ProjectResultSchema = z.strictObject({ result: ProjectSchema });
export const ProjectsResultSchema = z.strictObject({
  result: z.array(ProjectSchema).max(Limits.page),
});
export const ProjectSelectionResultSchema = z.strictObject({ result: ProjectSelectionSchema });
export const ProjectContextsResultSchema = z.strictObject({
  result: z.array(ProjectSelectionSchema).max(Limits.page),
});
export const ProjectEventsSchema = ReadEventsSchema.extend({
  topic: z.literal(ProjectSettings.topic),
});
export type Project = z.infer<typeof ProjectSchema>;
export type ProjectCreate = z.infer<typeof ProjectCreateSchema>;
export type ProjectUpdate = z.infer<typeof ProjectUpdateSchema>;
export type ProjectSelection = z.infer<typeof ProjectSelectionSchema>;
export type ProjectSelect = z.infer<typeof ProjectSelectSchema>;
export type ProjectContextRequest = z.infer<typeof ProjectContextRequestSchema>;

export const ProjectDashboardFormSchema = ProjectUpdateSchema.omit({
  expectedRevision: true,
  active: true,
  members: true,
}).extend({
  expectedRevision: z.coerce.number().int().positive(),
  active: z.enum(ProjectSettings.booleanValues),
});
export const ProjectMemberIdsFormSchema = z
  .array(z.string().max(36))
  .max(ProjectSettings.members + 1);
export const ProjectMemberRolesFormSchema = z
  .array(z.enum([...AccessRoles, ProjectSettings.removed]))
  .max(ProjectSettings.members + 1);
export const ProjectSelectFormSchema = ProjectSelectSchema.extend({
  expectedRevision: z.coerce.number().int().nonnegative(),
  projectId: z.union([z.uuid(), z.literal(Text.empty)]).transform((value) => value || null),
});
export const ProjectReleaseFormSchema = ProjectReleaseSchema.extend({
  expectedRevision: z.coerce.number().int().nonnegative(),
});
export const ProjectContextSelectFormSchema = ProjectSelectFormSchema.extend({
  contextId: z.uuid().optional(),
});
export const ProjectContextReleaseFormSchema = ProjectReleaseFormSchema.extend({
  contextId: z.uuid().optional(),
});

export const ProjectOperationSchemas = {
  [ProjectOperations.people]: {
    toolName: ProjectTools[ProjectOperations.people],
    input: ProjectPeopleSchema,
    output: ProjectPeopleResultSchema,
  },
  [ProjectOperations.create]: {
    toolName: ProjectTools[ProjectOperations.create],
    input: ProjectCreateSchema,
    output: ProjectResultSchema,
  },
  [ProjectOperations.update]: {
    toolName: ProjectTools[ProjectOperations.update],
    input: ProjectUpdateSchema,
    output: ProjectResultSchema,
  },
  [ProjectOperations.read]: {
    toolName: ProjectTools[ProjectOperations.read],
    input: ProjectReadSchema,
    output: ProjectResultSchema,
  },
  [ProjectOperations.list]: {
    toolName: ProjectTools[ProjectOperations.list],
    input: ProjectListSchema,
    output: ProjectsResultSchema,
  },
  [ProjectOperations.history]: {
    toolName: ProjectTools[ProjectOperations.history],
    input: ProjectHistorySchema,
    output: ProjectsResultSchema,
  },
  [ProjectOperations.events]: {
    toolName: ProjectTools[ProjectOperations.events],
    input: ProjectEventsSchema,
    output: EventResultSchema,
  },
  [ProjectOperations.selection]: {
    toolName: ProjectTools[ProjectOperations.selection],
    input: AboutInputSchema,
    output: ProjectSelectionResultSchema,
  },
  [ProjectOperations.select]: {
    toolName: ProjectTools[ProjectOperations.select],
    input: ProjectSelectSchema,
    output: ProjectSelectionResultSchema,
  },
  [ProjectOperations.contexts]: {
    toolName: ProjectTools[ProjectOperations.contexts],
    input: ProjectContextsSchema,
    output: ProjectContextsResultSchema,
  },
  [ProjectOperations.contextHistory]: {
    toolName: ProjectTools[ProjectOperations.contextHistory],
    input: ProjectContextHistorySchema,
    output: ProjectContextsResultSchema,
  },
  [ProjectOperations.release]: {
    toolName: ProjectTools[ProjectOperations.release],
    input: ProjectReleaseSchema,
    output: ProjectSelectionResultSchema,
  },
} as const;
