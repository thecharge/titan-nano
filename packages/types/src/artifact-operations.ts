import { ArtifactIndexSettings, ArtifactOperations, ArtifactTools } from "@titan/constants";
import { z } from "zod";
import {
  ArtifactListSchema,
  ArtifactReadSchema,
  ArtifactRecordSchema,
  ArtifactRevisionReadSchema,
  ArtifactRevisionSchema,
  ArtifactRootRegisterSchema,
  ArtifactRootSchema,
  ArtifactRootsSchema,
} from "./artifact-index.ts";

export const ArtifactRootResultSchema = z.strictObject({ result: ArtifactRootSchema });
export const ArtifactRootsResultSchema = z.strictObject({
  result: z.array(ArtifactRootSchema).max(ArtifactIndexSettings.page),
});
export const ArtifactResultSchema = z.strictObject({ result: ArtifactRecordSchema });
export const ArtifactListResultSchema = z.strictObject({
  result: z.array(ArtifactRecordSchema).max(ArtifactIndexSettings.page),
});
export const ArtifactRevisionResultSchema = z.strictObject({ result: ArtifactRevisionSchema });
export const ArtifactOperationSchemas = {
  [ArtifactOperations.registerRoot]: {
    toolName: ArtifactTools[ArtifactOperations.registerRoot],
    input: ArtifactRootRegisterSchema,
    output: ArtifactRootResultSchema,
  },
  [ArtifactOperations.root]: {
    toolName: ArtifactTools[ArtifactOperations.root],
    input: ArtifactReadSchema,
    output: ArtifactRootResultSchema,
  },
  [ArtifactOperations.roots]: {
    toolName: ArtifactTools[ArtifactOperations.roots],
    input: ArtifactRootsSchema,
    output: ArtifactRootsResultSchema,
  },
  [ArtifactOperations.read]: {
    toolName: ArtifactTools[ArtifactOperations.read],
    input: ArtifactReadSchema,
    output: ArtifactResultSchema,
  },
  [ArtifactOperations.list]: {
    toolName: ArtifactTools[ArtifactOperations.list],
    input: ArtifactListSchema,
    output: ArtifactListResultSchema,
  },
  [ArtifactOperations.revision]: {
    toolName: ArtifactTools[ArtifactOperations.revision],
    input: ArtifactRevisionReadSchema,
    output: ArtifactRevisionResultSchema,
  },
} as const;
