import {
  AccessRoles,
  CatalogKind,
  CatalogKinds,
  CatalogState,
  KnowledgeScopes,
  Limits,
  RunChainSettings,
  Text,
  TrustState,
  WorkflowStepKinds,
} from "@titan/constants";
import { z } from "zod";
import { RequestAccessSchema } from "./auth.ts";
import { ScriptDefinitionSchema, TemplateDefinitionSchema } from "./authoring.ts";
import { ComponentDefinitionSchema } from "./components.ts";
export const IdentitySchema = z.strictObject({
  workspaceId: z.uuid(),
  identityId: z.uuid(),
});
export const RequestIdentitySchema = IdentitySchema.extend({
  requestAccess: RequestAccessSchema.optional(),
  contextId: z.uuid().optional(),
});

export const MembershipSchema = z.strictObject({ role: z.enum(AccessRoles) });
export const PinnedReferenceSchema = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
});
export const ReferencesSchema = z.array(PinnedReferenceSchema).max(Limits.references);
export const SourceReferenceSchema = z
  .strictObject({
    sourceId: z.uuid(),
    digest: z.string().regex(Text.digestPattern),
    start: z.int().nonnegative(),
    end: z.int().positive(),
  })
  .refine((span) => span.end > span.start);

export const ItemAccessSchema = z.strictObject({
  projectId: z.uuid().nullable().default(null),
  readers: z
    .array(z.uuid())
    .max(Limits.references)
    .refine((ids) => new Set(ids).size === ids.length),
  writers: z
    .array(z.uuid())
    .max(Limits.references)
    .refine((ids) => new Set(ids).size === ids.length)
    .optional(),
  readerProjects: z
    .array(z.uuid())
    .max(Limits.references)
    .refine((ids) => new Set(ids).size === ids.length)
    .optional(),
  writerProjects: z
    .array(z.uuid())
    .max(Limits.references)
    .refine((ids) => new Set(ids).size === ids.length)
    .optional(),
});

export const KnowledgeSchema = z
  .strictObject({
    kind: z.literal(CatalogKind.knowledge),
    access: ItemAccessSchema.optional(),
    title: z.string().trim().min(1).max(Limits.title),
    claim: z.string().trim().min(1).max(Limits.instructions),
    scope: z.enum(KnowledgeScopes),
    ownerId: z.uuid(),
    projectId: z.uuid().nullable(),
    sources: z.array(SourceReferenceSchema).max(Limits.references),
    trust: z.literal(TrustState.unassessed),
  })
  .refine((entry) =>
    entry.scope === KnowledgeScopes[0] ? entry.projectId === null : entry.projectId !== null,
  );

export const SkillSchema = z.strictObject({
  kind: z.literal(CatalogKind.skill),
  access: ItemAccessSchema.optional(),
  title: z.string().trim().min(1).max(Limits.title),
  instructions: z.string().trim().min(1).max(Limits.instructions),
  dependencies: ReferencesSchema,
});

export const PersonaSchema = z.strictObject({
  kind: z.literal(CatalogKind.persona),
  access: ItemAccessSchema.optional(),
  title: z.string().trim().min(1).max(Limits.title),
  objective: z.string().trim().min(1).max(Limits.instructions),
  skills: ReferencesSchema,
});

export const WorkflowStepSchema = z.strictObject({
  key: z.string().regex(Text.keyPattern),
  skill: PinnedReferenceSchema,
  persona: PinnedReferenceSchema.nullable(),
  after: z.array(z.string().regex(Text.keyPattern)).max(Limits.steps),
  challengers: z.array(PinnedReferenceSchema).max(Limits.references).optional(),
  requireChallenge: z.boolean().optional(),
  stepKind: z.enum(WorkflowStepKinds).optional(),
  component: PinnedReferenceSchema.nullable().optional(),
  route: z.string().trim().min(1).max(Limits.title).nullable().optional(),
  script: PinnedReferenceSchema.nullable().optional(),
  template: PinnedReferenceSchema.nullable().optional(),
  inputMapping: z
    .record(z.string().min(1).max(Limits.title), z.string().max(RunChainSettings.maxMappingValue))
    .optional(),
});

export type WorkflowStep = z.infer<typeof WorkflowStepSchema>;
export const WorkflowSchema = z.strictObject({
  kind: z.literal(CatalogKind.workflow),
  access: ItemAccessSchema.optional(),
  title: z.string().trim().min(1).max(Limits.title),
  steps: z.array(WorkflowStepSchema).max(Limits.steps),
});

export const ComponentSchema = ComponentDefinitionSchema.extend({
  access: ItemAccessSchema.optional(),
});
export const ScriptSchema = ScriptDefinitionSchema.extend({ access: ItemAccessSchema.optional() });
export const TemplateSchema = TemplateDefinitionSchema.safeExtend({
  access: ItemAccessSchema.optional(),
});

export const CatalogContentSchema = z.union([
  ComponentSchema,
  ScriptSchema,
  TemplateSchema,
  KnowledgeSchema,
  SkillSchema,
  PersonaSchema,
  WorkflowSchema,
]);

export const CreateCatalogSchema = z.strictObject({
  deduplicate: z.boolean().optional(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  content: CatalogContentSchema,
});

export const UpdateCatalogSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  content: CatalogContentSchema,
});

export const DeleteCatalogSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
});

export const ReadCatalogSchema = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive().nullable().default(null),
});

export const ListCatalogSchema = z.strictObject({
  projectId: z.uuid().nullable().default(null),
  scope: z.enum(KnowledgeScopes).nullable().default(null),
  kind: z.enum(CatalogKinds).nullable().default(null),
  after: z.uuid().nullable().default(null),
  search: z.string().trim().min(1).max(Limits.title).nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const CatalogRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  revision: z.int().positive(),
  authorId: z.uuid(),
  digest: z.string().regex(Text.digestPattern),
  state: z.enum([CatalogState.draft, CatalogState.retired]),
  content: CatalogContentSchema,
});

export type CatalogContent = z.infer<typeof CatalogContentSchema>;
export const CatalogRowsSchema = z.array(z.strictObject({ record: CatalogRecordSchema }));
export const RequestRowsSchema = z.array(
  z.strictObject({
    digest: z.string().regex(Text.digestPattern),
    response: CatalogRecordSchema,
  }),
);
export const CurrentRowsSchema = z.array(
  z.strictObject({
    kind: z.enum(CatalogKinds),
    revision: z.int().positive(),
    retired: z.boolean(),
  }),
);
export const ItemWriteRowsSchema = z.array(
  z.strictObject({ ownerId: z.uuid(), content: CatalogContentSchema }),
);
export const MembershipRowsSchema = z.array(MembershipSchema);
export const DuplicateRowsSchema = z.array(z.strictObject({ id: z.uuid() }));
export const DependencyRowsSchema = z.array(z.strictObject({ kind: z.enum(CatalogKinds) }));
export const DependencySchema = PinnedReferenceSchema.extend({ kind: z.enum(CatalogKinds) });

export type CatalogDependency = z.infer<typeof DependencySchema>;
export type CatalogRecord = z.infer<typeof CatalogRecordSchema>;
export type Identity = z.infer<typeof RequestIdentitySchema>;
export type PinnedReference = z.infer<typeof PinnedReferenceSchema>;
export type Workflow = z.infer<typeof WorkflowSchema>;
export type CatalogCreate = z.infer<typeof CreateCatalogSchema>;
export type CatalogUpdate = z.infer<typeof UpdateCatalogSchema>;
export type CatalogDelete = z.infer<typeof DeleteCatalogSchema>;
export type CatalogRead = z.infer<typeof ReadCatalogSchema>;
export type CatalogList = z.infer<typeof ListCatalogSchema>;
