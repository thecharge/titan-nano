import type { Catalog } from "@titan/catalog";
import {
  AccessRole,
  AccessRoles,
  ApiContract,
  Discovery,
  FeatureOperations,
  Lifecycle,
  McpReadOnlyOperations,
  OperationName,
  OwnerOperations,
  RunOperations,
  ServerSettings,
  WriteOperations,
} from "@titan/constants";
import { DiscoveryMessages } from "@titan/messages";
import {
  DiscoveryInputSchema,
  DiscoverySchema,
  type Identity,
  type OperationDefinition,
} from "@titan/types";

export function operationRoles(name: string) {
  if (OwnerOperations.has(name)) return [AccessRole.owner];
  if (WriteOperations.has(name)) return [AccessRole.owner, AccessRole.editor];
  return [...AccessRoles];
}

export async function discoverCapabilities(
  catalog: Catalog,
  registry: readonly OperationDefinition[],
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
    capabilities: matches.slice(request.offset, end).map((entry) => {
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
        streams: entry.name === OperationName.eventsRead || entry.name === RunOperations.events,
      };
    }),
    limits: DiscoveryMessages.limits,
  });
}
