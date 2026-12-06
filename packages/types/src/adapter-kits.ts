import {
  AdapterDeliveryModes,
  AdapterProviders,
  ExtensionProviders,
  Limits,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const AdapterKitConfigSchema = z.strictObject({
  name: z.string().trim().min(1).max(Limits.title),
  instanceUrl: z.url().max(Limits.title),
  declaredVersion: z.string().trim().min(1).max(Limits.title),
  deliveryMode: z.enum(AdapterDeliveryModes),
  webhookSecret: z.string().min(8).max(Limits.title),
  accessToken: z.string().min(4).max(Limits.title),
  tokenExpiresAt: z.int().positive(),
  scopes: z.array(z.string().trim().min(1).max(Limits.title)).min(1),
  actorMap: z.record(z.string().trim().min(1).max(Limits.title), z.uuid()).default({}),
  allowExternalHost: z.boolean().default(false),
});
export type AdapterKitConfig = z.infer<typeof AdapterKitConfigSchema>;

export const GitHubIssuePayloadSchema = z.strictObject({
  deliveryId: z.string().trim().min(1).max(Limits.requestKey),
  repository: z.string().trim().min(1).max(Limits.title),
  issueNumber: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  body: z.string().trim().min(1).max(Limits.instructions),
  externalActor: z.string().trim().min(1).max(Limits.title),
});
export type GitHubIssuePayload = z.infer<typeof GitHubIssuePayloadSchema>;

export const GitLabMrPayloadSchema = z.strictObject({
  deliveryId: z.string().trim().min(1).max(Limits.requestKey),
  projectPath: z.string().trim().min(1).max(Limits.title),
  mergeRequestIid: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  description: z.string().trim().min(1).max(Limits.instructions),
  externalActor: z.string().trim().min(1).max(Limits.title),
  instanceUrl: z.url().max(Limits.title),
});
export type GitLabMrPayload = z.infer<typeof GitLabMrPayloadSchema>;

export const JiraIssuePayloadSchema = z.strictObject({
  deliveryId: z.string().trim().min(1).max(Limits.requestKey),
  issueKey: z.string().trim().min(1).max(Limits.title),
  summary: z.string().trim().min(1).max(Limits.title),
  priority: z.string().trim().min(1).max(Limits.title),
  transition: z.string().trim().min(1).max(Limits.title),
  externalActor: z.string().trim().min(1).max(Limits.title),
});
export type JiraIssuePayload = z.infer<typeof JiraIssuePayloadSchema>;

export const SlackThreadPayloadSchema = z.strictObject({
  deliveryId: z.string().trim().min(1).max(Limits.requestKey),
  channel: z.string().trim().min(1).max(Limits.title),
  threadTs: z.string().trim().min(1).max(Limits.title),
  text: z.string().trim().min(1).max(Limits.instructions),
  externalActor: z.string().trim().min(1).max(Limits.title),
});
export type SlackThreadPayload = z.infer<typeof SlackThreadPayloadSchema>;

export const ExtensionProviderNameSchema = z.enum(ExtensionProviders);
export type ExtensionProviderName = z.infer<typeof ExtensionProviderNameSchema>;

export const ExtensionStarterManifestSchema = z.strictObject({
  namespace: z.string().regex(Text.keyPattern),
  version: z.string().trim().min(1).max(Limits.title),
  coreApiVersion: z.int().positive(),
  provider: ExtensionProviderNameSchema,
  capabilities: z.array(z.string().trim().min(1).max(Limits.title)),
  operations: z.array(z.string().trim().min(1).max(Limits.title)),
  dependencies: z.array(z.string().regex(Text.keyPattern)).default([]),
  endpoint: z.url().max(Limits.title).nullable().default(null),
});
export type ExtensionStarterManifest = z.infer<typeof ExtensionStarterManifestSchema>;

export const ExtensionConformanceReportSchema = z.strictObject({
  namespace: z.string().min(1),
  installedId: z.uuid(),
  installedVersion: z.string().min(1),
  upgradedVersion: z.string().min(1),
  rolledBackVersion: z.string().min(1),
  removedState: z.string().min(1),
  passed: z.boolean(),
});
export type ExtensionConformanceReport = z.infer<typeof ExtensionConformanceReportSchema>;

export const ProviderBlueprintSummarySchema = z.strictObject({
  provider: z.enum(AdapterProviders),
  title: z.string().min(1),
  defaultEndpoint: z.url(),
  declaredVersion: z.string().min(1),
});
export type ProviderBlueprintSummary = z.infer<typeof ProviderBlueprintSummarySchema>;
