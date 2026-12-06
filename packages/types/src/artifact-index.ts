import {
  ArtifactIndexSettings,
  ArtifactRootSettings,
  ArtifactState,
  ArtifactStorageSettings,
  KnowledgeScope,
  KnowledgeScopes,
  Text,
} from "@titan/constants";
import { z } from "zod";
import {
  type ArtifactDirectoryIdentity,
  ArtifactDirectoryIdentitySchema,
  ArtifactLocalRootSchema,
} from "./artifact-storage.ts";

export const ArtifactScopeSchema = z.strictObject({
  workspaceId: z.uuid(),
  id: z.uuid(),
  scope: z.enum(KnowledgeScopes),
  ownerId: z.uuid(),
  projectId: z.uuid().nullable(),
});
export const ArtifactRootSchema = ArtifactScopeSchema.extend({ active: z.boolean() });
export type ArtifactRoot = z.infer<typeof ArtifactRootSchema>;
export const ArtifactRootRowsSchema = z.array(z.strictObject({ record: ArtifactRootSchema }));
export const ArtifactReadSchema = z.strictObject({ id: z.uuid() });
export const ArtifactPageSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(ArtifactIndexSettings.page).default(ArtifactIndexSettings.page),
});
export const ArtifactRootsSchema = ArtifactPageSchema.extend({
  active: z.boolean().nullable().default(null),
});
export const ArtifactListSchema = ArtifactPageSchema.extend({
  state: z.enum(ArtifactState).nullable().default(null),
  search: z.string().max(ArtifactIndexSettings.nameLength).default(Text.empty),
  mediaType: z.string().max(ArtifactIndexSettings.mediaTypeLength).nullable().default(null),
});
export const ArtifactRevisionReadSchema = ArtifactReadSchema.extend({
  revision: z.int().positive(),
});
export const ArtifactRecordSchema = ArtifactScopeSchema.extend({
  name: z.string().min(1).max(ArtifactIndexSettings.nameLength),
  mediaType: z.string().min(1).max(ArtifactIndexSettings.mediaTypeLength),
  tags: z
    .array(z.string().max(ArtifactIndexSettings.tagLength))
    .max(ArtifactIndexSettings.tagCount),
  metadata: z.record(z.string(), z.json()),
  state: z.enum(ArtifactState),
  revision: z.int().positive().nullable(),
});
export type ArtifactRecord = z.infer<typeof ArtifactRecordSchema>;
export const ArtifactRowsSchema = z.array(z.strictObject({ record: ArtifactRecordSchema }));
export const ArtifactRevisionSchema = z.strictObject({
  workspaceId: z.uuid(),
  id: z.uuid(),
  revision: z.int().positive(),
  rootId: z.uuid(),
  bytes: z.int().nonnegative().max(ArtifactStorageSettings.maximumBytes),
  checksum: z.string().regex(ArtifactStorageSettings.checksumPattern),
  mediaType: ArtifactRecordSchema.shape.mediaType,
  state: z.enum(ArtifactState),
});
export type ArtifactRevision = z.infer<typeof ArtifactRevisionSchema>;
export const ArtifactRevisionRowsSchema = z.array(
  z.strictObject({ record: ArtifactRevisionSchema }),
);

export const ArtifactRootCandidateSchema = ArtifactScopeSchema.pick({
  scope: true,
  ownerId: true,
  projectId: true,
}).extend({
  location: ArtifactLocalRootSchema,
});
export type ArtifactRootCandidate = z.infer<typeof ArtifactRootCandidateSchema>;
export const ArtifactRootRegisterSchema = ArtifactRootCandidateSchema.extend({
  requestKey: z.string().min(1).max(ArtifactRootSettings.requestKeyLength),
}).refine((value) =>
  value.scope === KnowledgeScope.user ? value.projectId === null : value.projectId !== null,
);
export const ArtifactRootDashboardFormSchema = ArtifactRootCandidateSchema.pick({
  location: true,
}).extend({
  requestKey: z.string().min(1).max(ArtifactRootSettings.requestKeyLength),
});
export const ArtifactStoredRootSchema = ArtifactRootSchema.extend({
  location: ArtifactLocalRootSchema,
  ...ArtifactDirectoryIdentitySchema.shape,
});
export type ArtifactStoredRoot = z.infer<typeof ArtifactStoredRootSchema>;
export const ArtifactStoredRootsSchema = z.array(
  z.strictObject({ record: ArtifactStoredRootSchema }),
);
export const ArtifactRootRequestRowsSchema = z.array(
  z.strictObject({ digest: z.string(), record: ArtifactRootSchema }),
);
export const ArtifactRootAllowedRowsSchema = z.array(z.strictObject({ allowed: z.boolean() }));
export type ArtifactRootVerifier = (
  candidate: ArtifactRootCandidate,
  registered: readonly ArtifactStoredRoot[],
) => Promise<ArtifactDirectoryIdentity>;
