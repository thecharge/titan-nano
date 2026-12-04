import { BoundaryRule } from "@titan/constants";
import { WorkspaceSourceSchema } from "@titan/types";

export const boundaryImportCases = [
  { source: "import type { Attributes } from '@opentelemetry/api';", findings: 0 },
  { source: "export type { Attributes } from '@opentelemetry/api';", findings: 0 },
  { source: "import { type Attributes } from '@opentelemetry/api';", findings: 0 },
  { source: "import { trace } from '@opentelemetry/api';", findings: 1 },
  { source: "export * from '@opentelemetry/api';", findings: 1 },
  { source: "import('@opentelemetry/api');", findings: 1 },
  { source: "import { type Attributes, trace } from '@opentelemetry/api';", findings: 1 },
];

export function vendorWorkspace(source: string) {
  return WorkspaceSourceSchema.parse({
    directory: "packages/types",
    manifest: {
      name: "@titan/types",
      exports: { ".": "./src/index.ts" },
      dependencies: { "@opentelemetry/api": "1.10.0" },
    },
    sources: { "src/index.ts": source },
  });
}

export const dependencyDirectionCases = [
  { owner: "@titan/server-app", dependency: "@titan/streams", rule: undefined },
  { owner: "@titan/catalog", dependency: "@titan/types", rule: undefined },
  { owner: "@titan/server", dependency: "@titan/telemetry", rule: undefined },
  { owner: "@titan/constants", dependency: "@titan/server", rule: BoundaryRule.CoreDirection },
  { owner: "@titan/catalog", dependency: "@titan/testing", rule: BoundaryRule.TestDirection },
  {
    owner: "@titan/catalog",
    dependency: "@modelcontextprotocol/sdk",
    rule: BoundaryRule.VendorIsolation,
  },
  { owner: "@titan/types", dependency: "@titan/server", rule: BoundaryRule.CoreDirection },
];
