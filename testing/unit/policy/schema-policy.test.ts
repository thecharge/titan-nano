import { expect, test } from "bun:test";
import { dataSchemaReadLimit, invalidDataSource } from "@titan/messages";
import { inspectDataSchemas } from "../../../tooling/scripts/schema-shapes.ts";
import {
  anonymousDataSchemaCases,
  declarationLimitSource,
  executableSchemaCases,
  importedSchemaCases,
  invalidSchemaDeclarationCounts,
  plainDataSchemaCases,
  validSchemaDeclarationCounts,
} from "../../factories/schema-policy.ts";

test.each(executableSchemaCases)("accepts executable contracts: %#", async (source) => {
  await expect(inspectDataSchemas({ "fixture.ts": source })).resolves.toEqual([]);
});

test.each(plainDataSchemaCases)("refuses data outside a schema: %#", async (source) => {
  const findings = await inspectDataSchemas({ "fixture.ts": source });
  expect(findings.map((finding) => finding.name)).toEqual(["Record"]);
});

test.each(anonymousDataSchemaCases)("refuses anonymous data shapes: %#", async (source) => {
  const findings = await inspectDataSchemas({ "fixture.ts": source });
  expect(findings.map((finding) => finding.name)).toEqual(["anonymous"]);
});

test.each(importedSchemaCases)(
  "checks imported data and executable declarations: $name",
  async ({ base, source, names }) => {
    const findings = await inspectDataSchemas({ "base.ts": base, "fixture.ts": source });
    expect(findings.map((finding) => finding.name)).toEqual(names);
  },
);

test.each(["export interface Missing {", "export type Missing = ;"])(
  "refuses invalid source before reporting schema ownership: %#",
  async (source) => {
    await expect(inspectDataSchemas({ "fixture.ts": source })).rejects.toThrow(
      invalidDataSource("fixture.ts"),
    );
  },
);

test.each(validSchemaDeclarationCounts)(
  "accepts a bounded declaration inventory: %s",
  async (count) => {
    await expect(inspectDataSchemas(declarationLimitSource(count))).resolves.toEqual([]);
  },
  30000,
);

test.each(invalidSchemaDeclarationCounts)(
  "refuses an oversized declaration inventory: %s",
  async (count) => {
    await expect(inspectDataSchemas(declarationLimitSource(count))).rejects.toThrow(
      dataSchemaReadLimit,
    );
  },
  30000,
);

test.each(["fixture.d.ts", "fixture.d.mts"])(
  "checks declaration files without rejecting declaration syntax: %s",
  async (file) => {
    const findings = await inspectDataSchemas({ [file]: "interface Record { value: string; }" });
    expect(findings).toEqual([{ file, name: "Record", line: 1 }]);
  },
);
