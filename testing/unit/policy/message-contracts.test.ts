import { expect, test } from "bun:test";
import { PlainFindingKind } from "@titan/constants";
import {
  asyncFileSystemViolation,
  boundaryFinding,
  boundarySummary,
  commitSubjectFailed,
  dashboardMutationReport,
  dataSchemaViolation,
  flatTestViolation,
  handChangesMissing,
  hookCheckResult,
  hookCommandFailed,
  invalidDataSource,
  invalidTestSource,
  invalidTypeScriptPolicy,
  licenseKey,
  licenseMissing,
  packagePolicySummary,
  pendingScenarios,
  plainFinding,
  plainSummary,
  promiseViolation,
  qualityFinding,
  qualityLocation,
  qualitySummary,
  sourceCommentViolation,
  specificationChecking,
  specificationFailure,
  specificationFinding,
  specificationSummary,
  testLayoutViolation,
  typeScriptPolicySummary,
} from "@titan/messages";

test.each(["first.ts", "second.ts"])(
  "keeps file locations in actionable diagnostics: %s",
  (file) => {
    expect(invalidDataSource(file)).toContain(file);
    expect(dataSchemaViolation(file, 12, "Request")).toContain(`${file}:12 Request`);
    expect(sourceCommentViolation(file, 12)).toContain(`${file}:12`);
    expect(promiseViolation(file, 12)).toContain(`${file}:12`);
    expect(asyncFileSystemViolation(file, 12)).toContain(`${file}:12`);
    expect(invalidTestSource(file)).toContain(file);
    expect(flatTestViolation(file, 12)).toContain(`${file}:12`);
    expect(testLayoutViolation(file)).toContain(file);
    expect(invalidTypeScriptPolicy(file)).toContain(file);
    expect(boundaryFinding("@titan/sdk", file, "dependency", "missing")).toContain(file);
    expect(qualityLocation(file, 12)).toBe(`${file}:12`);
    expect(plainFinding(PlainFindingKind.Long, file, 12, "Shorten this sentence")).toContain(
      `${file}:12`,
    );
  },
);
test.each([0, 2])("keeps check summaries and failure codes visible: %s", (count) => {
  expect(plainSummary(2, count)).toContain(`${count} finding`);
  expect(boundarySummary(2, count)).toContain(`${count} findings`);
  expect(packagePolicySummary(2, count)).toContain(`${count} findings`);
  expect(specificationSummary(2, 4, 8, 10, count)).toContain(`${count} errors`);
  expect(typeScriptPolicySummary(count)).toContain(String(count));
  expect(pendingScenarios(count)).toContain(String(count));
  expect(qualitySummary(2, 4, 8, count)).toContain(`${count}`);
  expect(hookCheckResult(["bun", "test"], count, 10.1)).toContain(`exit ${count}`);
  expect(hookCommandFailed(["bun", "test"], count)).toContain(`exit ${count}`);
});
test.each(["invalid request", "unsafe path"])(
  "preserves the reason in build diagnostics: %s",
  (reason) => {
    expect(specificationFinding("catalog", reason, "read")).toContain(reason);
    expect(specificationChecking(reason)).toContain(reason);
    expect(specificationFailure(reason)).toBe(`FAIL ${reason}`);
    expect(commitSubjectFailed(reason)).toBe(`FAIL ${reason}`);
    expect(qualityFinding("file.ts:1", reason)).toContain(reason);
    expect(qualityFinding("file.ts:1", reason, "other.ts:2")).toContain("other.ts:2");
    expect(licenseKey(reason, "1.0.0")).toBe(`${reason}@1.0.0`);
    expect(licenseMissing(reason)).toContain(reason);
    expect(handChangesMissing(["one.ts", "two.ts"])).toContain("one.ts, two.ts");
  },
);
test.each(["killed", "survived"])(
  "labels mutation results without granting release approval: %s",
  (status) => {
    const report = dashboardMutationReport(
      "checked-source-hash",
      [{ id: "guard", status }],
      "src/example.ts",
    );
    expect(report).toContain(`| guard | ${status} |`);
    expect(report).toContain("checked-source-hash");
    expect(report).toContain("does not prove complete formal or mutation coverage");
  },
);
