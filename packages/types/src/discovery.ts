import { AccessRoles, Discovery, TextSymbol } from "@titan/constants";
import { z } from "zod";

export const DiscoveryInputSchema = z.strictObject({
  search: z.string().trim().max(Discovery.searchLength).default(TextSymbol.Empty),
  offset: z.int().nonnegative().max(Discovery.maximumOffset).default(0),
  limit: z.int().positive().max(Discovery.maximum).default(Discovery.limit),
});
export const DiscoveryQuerySchema = DiscoveryInputSchema.extend({
  offset: z.coerce.number().pipe(DiscoveryInputSchema.shape.offset.unwrap()).optional(),
  limit: z.coerce.number().pipe(DiscoveryInputSchema.shape.limit.unwrap()).optional(),
});
export const CapabilitySchema = z.strictObject({
  operation: z.string().min(1),
  tool: z.string().min(1),
  description: z.string().min(1),
  apiUrl: z.url(),
  readOnly: z.boolean(),
  enabled: z.boolean(),
  permitted: z.boolean(),
  available: z.boolean(),
  streams: z.boolean(),
  roles: z.array(z.enum(AccessRoles)).min(1),
});
export const DiscoverySchema = z.strictObject({
  schemaVersion: z.literal(Discovery.version),
  serverVersion: z.string().min(1),
  apiVersion: z.string().min(1),
  dashboardUrl: z.url(),
  mcpUrl: z.url(),
  openapiUrl: z.url(),
  discoveryUrl: z.url(),
  total: z.int().nonnegative(),
  nextOffset: z.int().nonnegative().nullable(),
  capabilities: z.array(CapabilitySchema).max(Discovery.maximum),
  limits: z.string().min(1),
});
export const DiscoveryResultSchema = z.strictObject({ result: DiscoverySchema });

export const CapabilityDescribeInputSchema = z.strictObject({
  operation: z.string().trim().min(1).max(Discovery.searchLength).nullable().default(null),
  domain: z.string().trim().min(1).max(Discovery.searchLength).nullable().default(null),
});

export const CapabilityDomainSummarySchema = z.strictObject({
  domain: z.string().min(1),
  count: z.int().positive(),
  operations: z.array(z.string().min(1)).min(1),
});

export const CapabilityContractSchema = CapabilitySchema.extend({
  domain: z.string().min(1),
  requiredFields: z.array(z.string()),
  optionalFields: z.array(z.string()),
  inputSchema: z.record(z.string(), z.unknown()),
  outputSchema: z.record(z.string(), z.unknown()),
});

export const CapabilityDescribeSchema = z.strictObject({
  totalOperations: z.int().nonnegative(),
  domains: z.array(CapabilityDomainSummarySchema),
  contracts: z.array(CapabilityContractSchema).max(Discovery.maxDescribe),
});

export const CapabilityDescribeResultSchema = z.strictObject({
  result: CapabilityDescribeSchema,
});

export type CapabilityDiscovery = z.infer<typeof DiscoverySchema>;
export type CapabilityDescribeResult = z.infer<typeof CapabilityDescribeSchema>;
