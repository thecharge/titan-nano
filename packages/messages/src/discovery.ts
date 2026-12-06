export const DiscoveryMessages = {
  description:
    "Find registered operations, contracts, current access, and enabled features. Results describe this running server only.",
  describeDescription:
    "List capability domains or inspect exact input/output JSON Schemas and required fields for an operation or domain.",
  unknownOperation: "This capability operation is not registered on the running server.",
  limits:
    "Only registered operations are listed. Availability checks workspace roles and feature switches. Each call checks inputs and item access again. External host, cluster, and legal release checks remain open.",
} as const;
export function dashboardCapabilities(rows: string): string {
  return `<section class="panel" aria-label="Capabilities"><h2>Capabilities</h2><p><a href="/capabilities">Read capability discovery as JSON</a>. <a href="/openapi.json">Read the API contracts</a>.</p><p>Available means your workspace role and the current feature switch allow the operation. Item access is checked when you call it.</p><ul>${rows}</ul></section>`;
}
export function dashboardCapability(name: string, description: string, available: boolean): string {
  return `<li><strong>${name}</strong>: ${available ? "Available" : "Unavailable"}. ${description}</li>`;
}
