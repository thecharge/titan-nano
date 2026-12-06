import { BoundaryRule } from "@titan/constants";
import { type WorkspaceManifest, WorkspaceSourceSchema } from "@titan/types";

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

function graphWorkspace(name: string, source: string, manifest: Partial<WorkspaceManifest> = {}) {
  return WorkspaceSourceSchema.parse({
    directory: `packages/${name}`,
    manifest: { name: `@titan/${name}`, exports: { ".": "./src/index.ts" }, ...manifest },
    sources: { "src/index.ts": source },
  });
}

export function graphImport(source: string) {
  return [
    graphWorkspace("server", source, { dependencies: { "@titan/catalog": "workspace:*" } }),
    graphWorkspace("catalog", "export const value = 1;"),
  ];
}

export const acceptedGraphImports = [
  'import { Catalog } from "@titan/catalog";',
  'import type Catalog from "@titan/catalog";',
  'export { type Catalog } from "@titan/catalog";',
  'export type * from "@titan/catalog";',
  'type Catalog = import("@titan/catalog").Catalog;',
  'require("@titan/catalog");',
  "require(unknown);",
  'import "node:fs"; import "bun"; import "bun:test";',
  'import "./internal.ts";',
];

export const refusedGraphCases = [
  {
    name: "duplicate",
    workspaces: [graphWorkspace("catalog", ""), graphWorkspace("catalog", "")],
    rule: BoundaryRule.DuplicatePackage,
  },
  {
    name: "missing-workspace",
    workspaces: [
      graphWorkspace("server", "", { dependencies: { "@titan/catalog": "workspace:*" } }),
    ],
    rule: BoundaryRule.MissingWorkspace,
  },
  {
    name: "private-export",
    workspaces: graphImport('import "@titan/catalog/private";'),
    rule: BoundaryRule.PrivateExport,
  },
  {
    name: "relative-escape",
    workspaces: graphImport('import "../../catalog/src/index.ts";'),
    rule: BoundaryRule.CrossPackagePath,
  },
  {
    name: "undeclared",
    workspaces: [graphWorkspace("server", 'import "unlisted";')],
    rule: BoundaryRule.UndeclaredImport,
  },
  {
    name: "identity",
    workspaces: [graphWorkspace("server", "", { name: "@titan/catalog" })],
    rule: BoundaryRule.PackageIdentity,
  },
  {
    name: "missing-export",
    workspaces: [graphWorkspace("server", "", { exports: { ".": "./src/missing.ts" } })],
    rule: BoundaryRule.MissingExport,
  },
  {
    name: "empty-contract",
    workspaces: [graphWorkspace("server", "", { exports: {} })],
    rule: BoundaryRule.PublicContract,
  },
  {
    name: "no-contract",
    workspaces: [graphWorkspace("server", "", { exports: undefined })],
    rule: BoundaryRule.PublicContract,
  },
  {
    name: "cycle",
    workspaces: [
      graphWorkspace("server", "", { dependencies: { "@titan/catalog": "workspace:*" } }),
      graphWorkspace("catalog", "", { devDependencies: { "@titan/server": "workspace:*" } }),
    ],
    rule: BoundaryRule.DependencyCycle,
  },
];

export function graphCommand(name: string) {
  return [graphWorkspace(name, "", { exports: undefined, bin: { titan: "./src/index.ts" } })];
}
