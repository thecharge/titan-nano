import { expect, test } from "bun:test";
import { verificationDatabaseUrl } from "@titan/config";
import { DeliveryDatabase, DeliverySettings } from "@titan/constants";
import { DeliveryMessages } from "@titan/messages";

test.each(["titan_verify_a", "titan_verify_review1"])(
  "routes verification to its own database and schema: %s",
  (schema) => {
    const url = new URL(verificationDatabaseUrl(schema));
    expect(url.searchParams.get(DeliveryDatabase.schemaOption)).toBe(
      DeliveryDatabase.searchPath + schema,
    );
    expect(url.pathname).toBe(DeliveryDatabase.path + schema);
    url.searchParams.delete(DeliveryDatabase.schemaOption);
    url.pathname = new URL(DeliverySettings.database).pathname;
    expect(url.href).toBe(new URL(DeliverySettings.database).href);
  },
);

test.each(["titan_fixture", "titan_verify_a,public"])(
  "refuses a schema outside the verification namespace: %s",
  (schema) => {
    expect(() => verificationDatabaseUrl(schema)).toThrow(DeliveryMessages.verificationSchema);
  },
);
