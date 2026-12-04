import { expect, test } from "bun:test";
import { LintPolicySchema, RootTypeScriptPolicySchema } from "@titan/types";
import lint from "../../../biome.json" with { type: "json" };
import { inspectAsyncFileSystem } from "../../../tooling/scripts/check-async-fs.ts";
import { inspectFlatTests } from "../../../tooling/scripts/check-flat-tests.ts";
import { inspectPromises } from "../../../tooling/scripts/check-promises.ts";
import { inspectSourceComments } from "../../../tooling/scripts/check-source-comments.ts";
import config from "../../../tsconfig.json" with { type: "json" };
import {
  asyncFileCases,
  flatCases,
  lintPluginCases,
  lintRuleCases,
  promiseCases,
  sourceCommentCases,
  strictOptionCases,
} from "../../factories/policy.ts";

test.each(sourceCommentCases)("enforces the source comment rule: %#", ({ source, count }) => {
  expect(inspectSourceComments(source).length).toBe(count);
});

test.each(asyncFileCases)("enforces asynchronous file access: %#", ({ source, count }) => {
  expect(inspectAsyncFileSystem(source).length).toBe(count);
});

test.each(promiseCases)("enforces bounded promise use: %#", ({ source, count }) => {
  expect(inspectPromises(source).length).toBe(count);
});

test.each(flatCases)("enforces flat test cases: %#", async ({ source, count }) => {
  expect((await inspectFlatTests(source, "source.test.ts")).length).toBe(count);
});

test.each(strictOptionCases)(
  "rejects weakened TypeScript settings: $key=$value",
  ({ key, value, allowed }) => {
    const changed = { ...config, compilerOptions: { ...config.compilerOptions, [key]: value } };
    expect(RootTypeScriptPolicySchema.safeParse(changed).success).toBe(allowed);
  },
);

test.each(lintRuleCases)(
  "rejects weakened lint rules: $key=$value",
  ({ section, key, value, allowed }) => {
    const rules = structuredClone(lint.linter.rules);
    Object.assign(Reflect.get(rules, section), { [key]: value });
    const changed = {
      ...lint,
      linter: {
        ...lint.linter,
        rules,
      },
    };
    expect(LintPolicySchema.safeParse(changed).success).toBe(allowed);
  },
);

test.each(lintPluginCases)(
  "rejects replaced ownership plugins: $index $path",
  ({ index, path, allowed }) => {
    const plugins = structuredClone(lint.plugins);
    Object.assign(plugins[index] ?? {}, { path });
    expect(LintPolicySchema.safeParse({ ...lint, plugins }).success).toBe(allowed);
  },
);
