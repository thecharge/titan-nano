import { beforeAll, expect, test } from "bun:test";
import { LeaseProof } from "@titan/constants";
import { LeaseProofMessages } from "@titan/messages";
import { leaseProofSource } from "../../../tooling/scripts/lease-proof-source.ts";
import {
  invalidLeaseExpressions,
  invalidLeaseSources,
  leaseSources,
} from "../../factories/lease-proof.ts";

let files: Awaited<ReturnType<typeof leaseSources>>;
beforeAll(async () => {
  files = await leaseSources();
});

test.each(["input.running", "(input.now - input.startedAt < input.maximumRuntime)"])(
  "translates the checked expression: %s",
  (expression) => {
    const source = files.source.replace(/return \([\s\S]*\);/, `return ${expression};`);
    const translated = leaseProofSource(source, files.template);
    expect(translated).not.toContain(LeaseProof.marker);
    expect(translated).toContain("ensures Accept(");
    expect(translated).not.toContain("input.");
  },
);
test.each(invalidLeaseExpressions)("rejects expressions outside the proved subset: %s", (body) => {
  const source = files.source.replace(/return \([\s\S]*\);/, `return ${body};`);
  expect(() => leaseProofSource(source, files.template)).toThrow(LeaseProofMessages.invalidSource);
});
test.each(invalidLeaseSources)("rejects another source contract: %#", (source) => {
  expect(() => leaseProofSource(source, files.template)).toThrow(LeaseProofMessages.invalidSource);
});
test.each([
  "",
  `${LeaseProof.marker}${LeaseProof.marker}`,
  `${LeaseProof.marker}${" ".repeat(LeaseProof.maximumBytes)}`,
])("rejects an unchecked template body count: %#", (template) => {
  expect(() => leaseProofSource(files.source, template)).toThrow(
    LeaseProofMessages.invalidTemplate,
  );
});
