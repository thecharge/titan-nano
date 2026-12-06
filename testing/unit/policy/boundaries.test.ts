import { expect, test } from "bun:test";
import { declaredImport, dependencyDirection } from "../../../tooling/scripts/package-direction.ts";
import { inspectPackageGraph } from "../../../tooling/scripts/package-graph.ts";
import {
  acceptedGraphImports,
  boundaryImportCases,
  dependencyDirectionCases,
  graphCommand,
  graphImport,
  refusedGraphCases,
  vendorWorkspace,
} from "../../factories/boundaries.ts";

test.each(boundaryImportCases)(
  "limits vendor access to type imports: %#",
  ({ source, findings }) => {
    expect(inspectPackageGraph([vendorWorkspace(source)]).length).toBe(findings);
  },
);

test.each(dependencyDirectionCases)(
  "checks package dependency direction: %#",
  ({ owner, dependency, rule }) => {
    expect(dependencyDirection(owner, dependency)).toBe(rule);
  },
);

test.each([
  { name: "mdast", typeOnly: true, expected: true },
  { name: "mdast", typeOnly: false, expected: false },
  { name: "@example/tree", typeOnly: true, expected: true },
  { name: "@example/tree", typeOnly: false, expected: false },
  { name: "missing", typeOnly: true, expected: false },
])("checks declarations for $name with typeOnly=$typeOnly", ({ name, typeOnly, expected }) => {
  expect(
    declaredImport(name, { "@types/mdast": "4.0.4", "@types/example__tree": "1.0.0" }, typeOnly),
  ).toBe(expected);
});

test.each(acceptedGraphImports)("accepts public graph imports: %s", (source) => {
  expect(inspectPackageGraph(graphImport(source))).toEqual([]);
});
test.each(refusedGraphCases)("refuses an invalid package graph: $name", ({ workspaces, rule }) => {
  expect(inspectPackageGraph(workspaces).map((finding) => finding.rule)).toContain(rule);
});
test.each(["server", "catalog"])("accepts checked command entries: %s", (name) => {
  expect(inspectPackageGraph(graphCommand(name))).toEqual([]);
});
