import { expect, test } from "bun:test";
import { IdentityIssuerSchema, PersonUpdateSchema } from "@titan/types";
import {
  allowedIdentityIssuers,
  newPerson,
  peopleBindings,
  peopleRoles,
  refusedIdentityIssuers,
} from "../../factories/people.ts";

test.each(allowedIdentityIssuers)("accepts an explicit identity issuer: %s", (issuer) => {
  expect(IdentityIssuerSchema.safeParse(issuer).success).toBe(true);
});

test.each(refusedIdentityIssuers)("refuses an unsafe identity issuer: %s", (issuer) => {
  expect(IdentityIssuerSchema.safeParse(issuer).success).toBe(false);
});

test.each(["undefined", "not-a-url"])(
  "reports malformed identity issuers as checked input: %s",
  (issuer) => {
    expect(IdentityIssuerSchema.safeParse(issuer).success).toBe(false);
  },
);

test.each(peopleRoles)("accepts a bounded membership draft: %s", (role) => {
  expect(
    PersonUpdateSchema.safeParse({ ...newPerson(role), bindings: peopleBindings }).success,
  ).toBe(true);
});

test.each(["duplicate", "excessive"])("refuses unsafe subject bindings: %s", (mode) => {
  const bindings =
    mode === "duplicate"
      ? [...peopleBindings, ...peopleBindings]
      : Array.from({ length: 9 }, (_, index) => ({
          issuer: "https://identity.example",
          subject: String(index),
        }));
  expect(PersonUpdateSchema.safeParse({ ...newPerson(), bindings }).success).toBe(false);
});
