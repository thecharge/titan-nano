import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { Catalog } from "@titan/catalog";
import { TitanClient } from "@titan/sdk";
import { type Identity, JwtPolicySchema, type Person, PersonResultSchema } from "@titan/types";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { newPerson } from "./people-input.ts";
import { withPeopleServer } from "./people-server.ts";

export const authAlgorithms = ["RS256", "ES256"];
export const refusedTokens = [
  "signature",
  "issuer",
  "audience",
  "expired",
  "future",
  "old",
  "missing-subject",
  "missing-expiry",
  "backwards",
  "fraction",
  "algorithm",
  "unknown-key",
];
export const missingAccountTokens = [undefined, "", "bad-token", "Basic bad-token"];

export async function accountIssuer(algorithm = "ES256") {
  const pair = await generateKeyPair(algorithm, { extractable: true });
  const key = await exportJWK(pair.publicKey);
  const policy = JwtPolicySchema.parse({
    mode: "jwt",
    issuer: "https://identity.example/titan",
    audience: "titan-review",
    maximumAgeSeconds: 300,
    keys: [{ ...key, kid: "review-key", alg: algorithm, use: "sig", key_ops: ["verify"] }],
  });
  async function sign(
    subject = "owner-account",
    changes: Record<string, unknown> = {},
    header: Record<string, unknown> = {},
  ) {
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT({
      iss: policy.issuer,
      aud: policy.audience,
      sub: subject,
      iat: now,
      exp: now + 300,
      ...changes,
    })
      .setProtectedHeader({ alg: algorithm, kid: "review-key", ...header })
      .sign(pair.privateKey);
  }
  return { policy, sign, pair };
}

export async function wrongAccountToken(
  mode: string,
  issuer: Awaited<ReturnType<typeof accountIssuer>>,
) {
  const now = Math.floor(Date.now() / 1000);
  if (mode === "signature") return (await accountIssuer()).sign();
  if (mode === "issuer") return issuer.sign("owner-account", { iss: "https://other.example" });
  if (mode === "audience") return issuer.sign("owner-account", { aud: "other-workspace" });
  if (mode === "expired") return issuer.sign("owner-account", { iat: now - 60, exp: now - 20 });
  if (mode === "future") return issuer.sign("owner-account", { iat: now + 60, exp: now + 120 });
  if (mode === "old") return issuer.sign("owner-account", { iat: now - 360, exp: now + 60 });
  if (mode === "missing-subject") return issuer.sign("owner-account", { sub: undefined });
  if (mode === "missing-expiry") return issuer.sign("owner-account", { exp: undefined });
  if (mode === "backwards") return issuer.sign("owner-account", { iat: now, exp: now - 1 });
  if (mode === "fraction") return issuer.sign("owner-account", { iat: now - 0.5 });
  if (mode === "algorithm")
    return new SignJWT({}).setProtectedHeader({ alg: "HS256" }).sign(new Uint8Array(32));
  return issuer.sign("owner-account", {}, { kid: "other-key" });
}

export async function withAccounts<T>(
  work: (
    catalog: Catalog,
    owner: Identity,
    base: URL,
    issuer: Awaited<ReturnType<typeof accountIssuer>>,
    members: Person[],
  ) => Promise<T>,
  algorithm = "ES256",
): Promise<T> {
  return withPeopleServer(async (catalog, owner, base) => {
    const issuer = await accountIssuer(algorithm);
    await catalog.people.update(owner, {
      ...newPerson("owner", owner.identityId),
      bindings: [{ issuer: issuer.policy.issuer, subject: "owner-account" }],
    });
    const members: Person[] = [];
    for (const role of ["reader", "editor"])
      members.push(
        await catalog.people.update(owner, {
          ...newPerson(role),
          bindings: [{ issuer: issuer.policy.issuer, subject: `${role}-account` }],
        }),
      );
    const client = new TitanClient({ origin: base.origin });
    await client.call("access.update", {
      expectedRevision: 0,
      requestKey: crypto.randomUUID(),
      policy: issuer.policy,
      proofToken: await issuer.sign(),
    });
    return work(catalog, owner, base, issuer, members);
  });
}

export async function accountPost(base: URL, operation: string, input: unknown, token?: string) {
  return fetch(new URL(`/api/v1/${operation}`, base), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(input),
  });
}

export const accountCases = [
  { algorithm: "RS256", role: "reader" },
  { algorithm: "RS256", role: "editor" },
  { algorithm: "ES256", role: "reader" },
  { algorithm: "ES256", role: "editor" },
];

export function requiredMember(members: Person[], role: string): Person {
  const member = members.find((item) => item.role === role);
  if (!member) throw new Error("Missing member");
  return member;
}

export async function signedMember(base: URL, token: string) {
  const client = new Client({ name: "signed-person", version: "1" });
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL("/mcp", base), {
        requestInit: { headers: { authorization: `Bearer ${token}` } },
      }),
    );
    const reply = await client.callTool({ name: "people_me", arguments: {} });
    return PersonResultSchema.parse(reply.structuredContent).result;
  } finally {
    await client.close();
  }
}

async function readClosedStream(reader: ReadableStreamDefaultReader<Uint8Array>) {
  let output = "";
  for (let count = 0; count < 10; count++) {
    const next = await reader.read();
    if (next.done) break;
    output += new TextDecoder().decode(next.value);
  }
  return output;
}

export async function closedAccountStream(mode: string) {
  return withAccounts(async (catalog, owner, base, issuer, members) => {
    const member = requiredMember(members, "reader");
    const token = await issuer.sign(
      "reader-account",
      mode === "expired" ? { exp: Math.floor(Date.now() / 1000) + 2 } : {},
    );
    const stop = new AbortController();
    const response = await fetch(new URL("/api/v1/events.read", base), {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        accept: "text/event-stream",
        "content-type": "application/json",
      },
      body: "{}",
      signal: AbortSignal.any([stop.signal, AbortSignal.timeout(6000)]),
    });
    const reader = response.body?.getReader();
    if (!reader) throw new Error("Missing stream");
    try {
      const first = new TextDecoder().decode((await reader.read()).value);
      if (mode === "revoked")
        await catalog.people.update(owner, {
          ...newPerson("reader", member.identityId),
          expectedRevision: 1,
          active: false,
          bindings: member.bindings,
        });
      return { status: response.status, first, output: await readClosedStream(reader) };
    } finally {
      stop.abort();
      await reader.cancel();
      reader.releaseLock();
    }
  });
}
