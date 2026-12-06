import { createHash } from "node:crypto";
import type { Catalog } from "@titan/catalog";
import { CatalogError } from "@titan/catalog";
import {
  AccessRole,
  AccessRoles,
  ApiContract,
  Discovery,
  ErrorCode,
  EventOperations,
  FeatureFields,
  FeatureOperations,
  Lifecycle,
  McpReadOnlyOperations,
  OwnerOperations,
  ServerSettings,
  SettingsFields,
  VerificationLimits,
  WriteOperations,
} from "@titan/constants";
import { DiscoveryMessages, VerificationMessages } from "@titan/messages";
import {
  CapabilityDescribeInputSchema,
  CapabilityDescribeSchema,
  ControlManifestSchema,
  DashboardQuerySchema,
  DiscoveryInputSchema,
  DiscoverySchema,
  type Identity,
  type OperationHandler,
  type SettingsValues,
  SettingsValuesSchema,
  SkillGuideInputSchema,
  SkillGuideSchema,
} from "@titan/types";
import { z } from "zod";

export function operationRoles(name: string) {
  if (OwnerOperations.has(name)) return [AccessRole.owner];
  if (WriteOperations.has(name)) return [AccessRole.owner, AccessRole.editor];
  return [...AccessRoles];
}

function capabilitySummary(
  entry: OperationHandler,
  role: string,
  settings: SettingsValues,
  origin: string,
) {
  const feature = FeatureOperations.find((rule) =>
    rule.operations.some((name) => name === entry.name),
  );
  const enabled = feature === undefined || settings[feature.key];
  const roles = operationRoles(entry.name);
  const permitted = roles.some((allowed) => allowed === role);
  return {
    operation: entry.name,
    tool: entry.toolName,
    description: entry.description,
    apiUrl: new URL(ApiContract.prefix + entry.name, origin).href,
    readOnly: McpReadOnlyOperations.has(entry.name),
    enabled,
    permitted,
    available: enabled && permitted,
    roles,
    streams: EventOperations.has(entry.name),
  };
}

function operationDomain(name: string): string {
  const dot = name.indexOf(Discovery.domainSeparator);
  return dot > 0 ? name.slice(0, dot) : Discovery.coreDomain;
}

function buildDomainSummaries(registry: readonly OperationHandler[]) {
  const grouped = new Map<string, string[]>();
  for (const entry of registry) {
    const domain = operationDomain(entry.name);
    const list = grouped.get(domain);
    if (list) list.push(entry.name);
    else grouped.set(domain, [entry.name]);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([domain, operations]) => ({ domain, count: operations.length, operations }));
}

function extractFieldLists(schema: Record<string, unknown>) {
  const props = Object.keys(Object(schema[Discovery.propertiesKey]));
  const rawReq = schema[Discovery.requiredKey];
  const reqSet = new Set(Array.isArray(rawReq) ? rawReq.map(String) : []);
  return {
    requiredFields: props.filter((key) => reqSet.has(key)),
    optionalFields: props.filter((key) => !reqSet.has(key)),
  };
}

export async function discoverCapabilities(
  catalog: Catalog,
  registry: readonly OperationHandler[],
  identity: Identity,
  input: unknown,
  origin: string,
) {
  const request = DiscoveryInputSchema.parse(input);
  const role = await catalog.checkAccess(identity);
  const settings = await catalog.settings.effective(identity);
  const matches = registry.filter((entry) =>
    [entry.name, entry.toolName, entry.description].some((text) =>
      text.toLowerCase().includes(request.search.toLowerCase()),
    ),
  );
  const end = request.offset + request.limit;
  return DiscoverySchema.parse({
    schemaVersion: Discovery.version,
    serverVersion: ServerSettings.version,
    apiVersion: ApiContract.version,
    dashboardUrl: new URL(Lifecycle.dashboardPath, origin).href,
    mcpUrl: new URL(ServerSettings.mcpPath, origin).href,
    openapiUrl: new URL(ServerSettings.openapiPath, origin).href,
    discoveryUrl: new URL(Discovery.path, origin).href,
    total: matches.length,
    nextOffset: end < matches.length ? end : null,
    capabilities: matches
      .slice(request.offset, end)
      .map((entry) => capabilitySummary(entry, role, settings, origin)),
    limits: DiscoveryMessages.limits,
  });
}

export async function describeCapabilities(
  catalog: Catalog,
  registry: readonly OperationHandler[],
  identity: Identity,
  input: unknown,
  origin: string,
) {
  const request = CapabilityDescribeInputSchema.parse(input);
  const role = await catalog.checkAccess(identity);
  const settings = await catalog.settings.effective(identity);
  const domains = buildDomainSummaries(registry);
  let selected: readonly OperationHandler[] = [];
  if (request.operation !== null) {
    const found = registry.find((entry) => entry.name === request.operation);
    if (!found) throw new CatalogError(ErrorCode.missing, DiscoveryMessages.unknownOperation);
    selected = [found];
  } else if (request.domain !== null) {
    selected = registry
      .filter((entry) => operationDomain(entry.name) === request.domain)
      .slice(0, Discovery.maxDescribe);
  }
  const contracts = selected.map((entry) => {
    const inputSchema = z.toJSONSchema(entry.input);
    const outputSchema = z.toJSONSchema(entry.output);
    const fields = extractFieldLists(inputSchema);
    return {
      ...capabilitySummary(entry, role, settings, origin),
      domain: operationDomain(entry.name),
      ...fields,
      inputSchema,
      outputSchema,
    };
  });
  return CapabilityDescribeSchema.parse({
    totalOperations: registry.length,
    domains,
    contracts,
  });
}

export async function readControlManifest(
  catalog: Catalog,
  registry: readonly OperationHandler[],
  identity: Identity,
) {
  await catalog.checkAccess(identity);
  const dashboardViews = [...DashboardQuerySchema.shape.view.unwrap().options];
  const settingsFields = Object.keys(SettingsValuesSchema.shape);
  const featureSwitches = Object.keys(FeatureFields);
  const declared = new Set([...Object.keys(SettingsFields), ...featureSwitches]);
  const unregisteredSettings = settingsFields.filter((key) => !declared.has(key));
  return ControlManifestSchema.parse({
    dashboardViews,
    settingsFields,
    featureSwitches,
    operationCount: registry.length,
    unregisteredSettings,
  });
}

export async function generateSkillGuide(
  catalog: Catalog,
  registry: readonly OperationHandler[],
  identity: Identity,
  input: unknown,
) {
  const request = SkillGuideInputSchema.parse(input);
  await catalog.checkAccess(identity);
  const selected =
    request.domain === null
      ? registry
      : registry.filter((entry) => operationDomain(entry.name) === request.domain);
  const signaturePayload = selected.map((entry) => ({
    name: entry.name,
    tool: entry.toolName,
    roles: operationRoles(entry.name),
    readOnly: McpReadOnlyOperations.has(entry.name),
  }));
  const contractDigest = createHash(Discovery.hashAlgorithm)
    .update(JSON.stringify(signaturePayload))
    .digest(Discovery.hashEncoding);
  if (request.expectedContractDigest !== null && request.expectedContractDigest !== contractDigest)
    throw new CatalogError(ErrorCode.conflict, VerificationMessages.staleContract);
  const lines = selected.map(
    (entry) =>
      VerificationLimits.guideLinePrefix +
      entry.name +
      VerificationLimits.guideToolSeparator +
      entry.toolName +
      VerificationLimits.guideRoleSeparator +
      operationRoles(entry.name).join(VerificationLimits.commaSpace) +
      VerificationLimits.guideDescSeparator +
      entry.description,
  );
  return SkillGuideSchema.parse({
    contractDigest,
    operationCount: selected.length,
    authoritativeSource: VerificationLimits.authoritativeSource,
    authoredTextCanAlterAuthority: false,
    markdown: VerificationLimits.guideHeading + lines.join(VerificationLimits.newline),
  });
}
