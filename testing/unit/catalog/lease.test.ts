import { expect, test } from "bun:test";
import { acceptLease } from "@titan/catalog";
import { LeaseCheckSchema } from "@titan/types";
import { refusedLeaseChecks, validLeaseChecks } from "../../factories/lease-proof.ts";

test.each(validLeaseChecks)("accepts the current lease: $name", ({ input }) => {
  expect(acceptLease(input)).toBe(true);
});
test.each(refusedLeaseChecks)("refuses an unsafe lease: $name", ({ input }) => {
  expect(acceptLease(input)).toBe(false);
});
test.each([9007199254740992, 1.5])(
  "rejects number input at the exact-value boundary: %s",
  (now) => {
    expect(LeaseCheckSchema.safeParse({ ...validLeaseChecks[0]?.input, now }).success).toBe(false);
  },
);
