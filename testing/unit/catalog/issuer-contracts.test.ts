import { expect, test } from "bun:test";
import { PeopleSettings } from "@titan/constants";
import { IdentityIssuerSchema, PersonSchema, PersonUpdateSchema } from "@titan/types";

test.each([PersonUpdateSchema, PersonSchema])(
  "retains issuer limits in membership input and output contracts: %#",
  (schema) => {
    expect(schema.toJSONSchema()).toMatchObject({
      properties: {
        bindings: {
          items: {
            properties: {
              issuer: { type: "string", format: "uri", maxLength: PeopleSettings.issuerLength },
            },
          },
        },
      },
    });
  },
);

test.each(["undefined", "not-a-url"])(
  "refuses malformed issuers without throwing outside schema validation: %s",
  (issuer) => {
    expect(IdentityIssuerSchema.safeParse(issuer).success).toBe(false);
  },
);
