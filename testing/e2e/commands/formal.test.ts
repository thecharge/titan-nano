import { expect, test } from "bun:test";
import { LeaseProof } from "@titan/constants";
import { leaseProofCommand, stageLeaseProofGuide } from "../../factories/lease-proof.ts";

test("runs the checked lease proof and generates its guide", async () => {
  const report = await leaseProofCommand();
  expect(report.baseline.code).toBe(0);
  expect(report.baseline.output).toContain(LeaseProof.passed);
  expect(report.audit.code).toBe(0);
  expect(report.audit.output).toContain(LeaseProof.auditPassed);
  expect(report.mutants.map((entry) => entry.id)).toEqual(
    LeaseProof.mutants.map((entry) => entry.id),
  );
  expect(report.mutants.every((entry) => entry.execution.code === LeaseProof.proofFailure)).toBe(
    true,
  );
  expect(
    report.mutants.every((entry) => entry.execution.output.includes(LeaseProof.counterexample)),
  ).toBe(true);
  expect(report.checkedFiles.map(([file]) => file)).toEqual([...LeaseProof.checkedFiles]);
  await stageLeaseProofGuide(report.sourceHash);
}, 90000);
