import { expect, test } from "bun:test";
import { verifyAccountToken } from "@titan/server";
import { JwtPolicySchema } from "@titan/types";
import {
  accountIssuer,
  authAlgorithms,
  refusedTokens,
  wrongAccountToken,
} from "../../factories/auth.ts";

test.each(authAlgorithms)("checks a signed %s account token", async (algorithm) => {
  const issuer = await accountIssuer(algorithm);
  expect(await verifyAccountToken(issuer.policy, await issuer.sign())).toMatchObject({
    issuer: issuer.policy.issuer,
    subject: "owner-account",
  });
});

test.each(refusedTokens)("refuses an unsafe signed token: %s", async (mode) => {
  const issuer = await accountIssuer();
  await expect(
    verifyAccountToken(issuer.policy, await wrongAccountToken(mode, issuer)),
  ).rejects.toMatchObject({ code: "ACCESS_DENIED" });
});

test.each([0, 8193])("refuses an empty or oversized token: %s", async (size) => {
  const token = "x".repeat(size);
  const issuer = await accountIssuer();
  await expect(verifyAccountToken(issuer.policy, token)).rejects.toMatchObject({
    code: "ACCESS_DENIED",
  });
});

test.each(["private", "duplicate", "weak", "symmetric", "unknown"])(
  "refuses unsafe public key settings: %s",
  async (mode) => {
    const issuer = await accountIssuer("RS256");
    const key = issuer.policy.keys[0];
    const keys =
      mode === "duplicate"
        ? [key, key]
        : [
            {
              ...key,
              ...(mode === "private" ? { d: "private-value" } : {}),
              ...(mode === "weak" ? { n: Buffer.from([1, 0, 1]).toString("base64url") } : {}),
              ...(mode === "symmetric"
                ? { kty: "oct", k: Buffer.from("secret").toString("base64url") }
                : {}),
              ...(mode === "unknown" ? { jku: "https://foreign.example/keys" } : {}),
            },
          ];
    expect(JwtPolicySchema.safeParse({ ...issuer.policy, keys }).success).toBe(false);
  },
);
