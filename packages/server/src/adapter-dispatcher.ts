import { CatalogError } from "@titan/catalog";
import { AdapterLimits, ErrorCode, Limits, ServerSettings } from "@titan/constants";
import { AdapterMessages } from "@titan/messages";
import {
  type AdapterConnectionRecord,
  type AdapterDispatchInput,
  type AdapterDispatchOutcome,
  AdapterDispatchOutcomeSchema,
} from "@titan/types";

export async function dispatchAdapterHttp(
  connection: AdapterConnectionRecord,
  request: AdapterDispatchInput,
): Promise<AdapterDispatchOutcome> {
  if (!ServerSettings.localHosts.has(new URL(connection.instanceUrl).hostname))
    throw new CatalogError(ErrorCode.denied, AdapterMessages.missingScope);
  const response = await fetch(connection.instanceUrl, {
    method: AdapterLimits.post,
    headers: {
      [AdapterLimits.contentTypeHeader]: AdapterLimits.contentTypeJson,
      [AdapterLimits.authHeader]: `${AdapterLimits.bearerPrefix}${connection.accessToken}`,
      [AdapterLimits.actionHeader]: request.action,
      [AdapterLimits.providerHeader]: connection.provider,
    },
    body: JSON.stringify({ targetKey: request.targetKey, body: request.body }),
    signal: AbortSignal.timeout(AdapterLimits.defaultTimeoutMs),
  });
  const text = (await response.text()).slice(0, Limits.instructions);
  if (response.status === AdapterLimits.statusRateLimited)
    throw new CatalogError(ErrorCode.rateLimited, AdapterMessages.rateLimited);
  if (response.status === AdapterLimits.statusForbidden)
    throw new CatalogError(ErrorCode.denied, AdapterMessages.missingScope);
  if (response.status === AdapterLimits.statusConflict)
    throw new CatalogError(ErrorCode.conflict, AdapterMessages.downstreamConflict);
  return AdapterDispatchOutcomeSchema.parse({
    connectionId: connection.id,
    provider: connection.provider,
    action: request.action,
    targetKey: request.targetKey,
    httpStatus: response.status,
    responseBody: text,
  });
}
