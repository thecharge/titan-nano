import { AdapterKitSettings } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const AdapterKitMessages = {
  externalHostRefused: "Isolated adapter verification refuses non-loopback external hosts.",
  contractDrift: "Provider payload or response drifted from the declared contract.",
  unknownBlueprint: "This provider blueprint is not available.",
} as const;

export function adapterBlueprintCard(
  provider: string,
  title: string,
  version: string,
  instructions: string,
  defaultEndpoint: string,
  routeCount: number,
): string {
  return `<article class="row"><div class="row-heading"><h3>${escapeDashboard(title)}</h3><span class="tag tag-accepted">${escapeDashboard(provider)}</span></div><p class="meta">Version ${escapeDashboard(version)} | ${routeCount} routes</p><p>${escapeDashboard(instructions)}</p><form class="actions" method="post" action="/dashboard/${AdapterKitSettings.blueprintAction}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="provider" value="${escapeDashboard(provider)}"><label>Endpoint URL<input name="endpoint" type="url" value="${escapeDashboard(defaultEndpoint)}" required></label><button type="submit" class="secondary">Add adaptable component</button></form></article>`;
}
