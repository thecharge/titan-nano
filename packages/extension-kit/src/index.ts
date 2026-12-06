import { createHmac } from "node:crypto";
import {
  AdapterKitSettings,
  ExtensionOperations,
  ExtensionProvider,
  TextSymbol,
} from "@titan/constants";
import { AdapterKitMessages } from "@titan/messages";
import type { TitanClient } from "@titan/sdk";
import {
  type ExtensionConformanceReport,
  ExtensionConformanceReportSchema,
  type ExtensionProviderName,
  type ExtensionStarterManifest,
  ExtensionStarterManifestSchema,
} from "@titan/types";

export function assertIsolatedLocalEndpoint(endpoint: string, allowExternalHost = false): URL {
  const parsed = new URL(endpoint);
  if (
    parsed.protocol !== AdapterKitSettings.httpProtocol &&
    parsed.protocol !== AdapterKitSettings.httpsProtocol
  )
    throw new Error(AdapterKitMessages.externalHostRefused);
  if (!allowExternalHost && !AdapterKitSettings.loopbackHosts.includes(parsed.hostname))
    throw new Error(AdapterKitMessages.externalHostRefused);
  return parsed;
}

export function signAdapterPayload(secret: string, rawPayload: string): string {
  return createHmac(AdapterKitSettings.hmacAlgorithm, secret)
    .update(rawPayload)
    .digest(AdapterKitSettings.hex);
}

export function createDeclarativeExtensionManifest(
  namespace: string,
  version: string = AdapterKitSettings.extensionInitialVersion,
  capabilities: readonly string[] = [AdapterKitSettings.extensionDefaultCapability],
  operations: readonly string[] = [AdapterKitSettings.extensionDefaultOperation],
): ExtensionStarterManifest {
  return ExtensionStarterManifestSchema.parse({
    namespace,
    version,
    coreApiVersion: AdapterKitSettings.extensionApiVersion,
    provider: ExtensionProvider.custom,
    capabilities: [...capabilities],
    operations: [...operations],
    dependencies: [],
    endpoint: null,
  });
}

export function createIsolatedAdapterManifest(
  provider: ExtensionProviderName,
  namespace: string,
  endpoint: string,
  version: string = AdapterKitSettings.extensionInitialVersion,
  capabilities: readonly string[] = [AdapterKitSettings.extensionDefaultCapability],
  operations: readonly string[] = [AdapterKitSettings.extensionDefaultOperation],
): ExtensionStarterManifest {
  assertIsolatedLocalEndpoint(endpoint);
  return ExtensionStarterManifestSchema.parse({
    namespace,
    version,
    coreApiVersion: AdapterKitSettings.extensionApiVersion,
    provider,
    capabilities: [...capabilities],
    operations: [...operations],
    dependencies: [],
    endpoint,
  });
}

export async function runExtensionConformance(
  client: TitanClient,
  manifest: ExtensionStarterManifest,
): Promise<ExtensionConformanceReport> {
  const checked = ExtensionStarterManifestSchema.parse(manifest);
  const installed = (
    await client.call(ExtensionOperations.install, {
      requestKey: AdapterKitSettings.requestPrefix + crypto.randomUUID(),
      namespace: checked.namespace,
      version: checked.version,
      coreApiVersion: checked.coreApiVersion,
      provider: checked.provider,
      capabilities: checked.capabilities,
      operations: checked.operations,
      dependencies: checked.dependencies,
    })
  ).result;
  const upgraded = (
    await client.call(ExtensionOperations.update, {
      id: installed.id,
      expectedRevision: installed.revision,
      requestKey: AdapterKitSettings.requestPrefix + crypto.randomUUID(),
      version: AdapterKitSettings.extensionUpgradeVersion,
      coreApiVersion: checked.coreApiVersion,
      capabilities: checked.capabilities,
      operations: checked.operations,
      privilegesApproved: false,
    })
  ).result;
  const rolledBack = (
    await client.call(ExtensionOperations.update, {
      id: upgraded.id,
      expectedRevision: upgraded.revision,
      requestKey: AdapterKitSettings.requestPrefix + crypto.randomUUID(),
      version: checked.version,
      coreApiVersion: checked.coreApiVersion,
      capabilities: checked.capabilities,
      operations: checked.operations,
      privilegesApproved: false,
    })
  ).result;
  const removed = (
    await client.call(ExtensionOperations.remove, {
      id: rolledBack.id,
      expectedRevision: rolledBack.revision,
      requestKey: AdapterKitSettings.requestPrefix + crypto.randomUUID(),
    })
  ).result;
  return ExtensionConformanceReportSchema.parse({
    namespace: checked.namespace,
    installedId: installed.id,
    installedVersion: installed.activeVersion,
    upgradedVersion: upgraded.activeVersion,
    rolledBackVersion: rolledBack.activeVersion,
    removedState: removed.state || TextSymbol.Empty,
    passed:
      installed.activeVersion === checked.version &&
      upgraded.activeVersion === AdapterKitSettings.extensionUpgradeVersion &&
      rolledBack.activeVersion === checked.version,
  });
}
