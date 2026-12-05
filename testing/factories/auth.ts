import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { Catalog } from "@titan/catalog";
import { TitanClient, TitanClientError } from "@titan/sdk";
import {
  CreateCatalogSchema,
  type Identity,
  JwtPolicySchema,
  type Person,
  PersonResultSchema,
} from "@titan/types";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { newPerson } from "./people-input.ts";
import { withPeopleServer } from "./people-server.ts";

export const authAlgorithms = ["RS256", "ES256"];
export const changedAccessCases = [
  { mode: "local", transport: "api" },
  { mode: "local", transport: "mcp" },
  { mode: "local", transport: "sdk" },
  { mode: "jwt", transport: "api" },
  { mode: "jwt", transport: "mcp" },
  { mode: "jwt", transport: "sdk" },
];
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

export async function changedAccessWrite(mode: string, transport: string) {
  return withPeopleServer(async (catalog, owner, base) => {
    const issuer = await accountIssuer();
    let token: string | undefined;
    if (mode === "jwt") {
      await catalog.people.update(owner, {
        ...newPerson("owner", owner.identityId),
        bindings: [{ issuer: issuer.policy.issuer, subject: "owner-account" }],
      });
      token = await issuer.sign();
      const enabled = await accountPost(base, "access.update", {
        expectedRevision: 0,
        requestKey: crypto.randomUUID(),
        policy: issuer.policy,
        proofToken: token,
      });
      if (!enabled.ok) throw new Error("Account setup refused");
    }
    const create = catalog.create.bind(catalog);
    catalog.create = async (identity, input) => {
      catalog.create = create;
      const current = await catalog.access.read(owner);
      const changed = await accountPost(
        base,
        "access.update",
        {
          expectedRevision: current.revision,
          requestKey: crypto.randomUUID(),
          policy: current.policy,
          ...(token ? { proofToken: token } : {}),
        },
        token,
      );
      if (!changed.ok) throw new Error("Sign-in change refused");
      return create(identity, input);
    };
    const input = {
      requestKey: crypto.randomUUID(),
      content: {
        kind: "skill",
        title: "Changed access write",
        instructions: "Check access.",
        dependencies: [],
      },
    };
    const refused = await accountCreate(base, transport, input, token);
    const afterRefusal = await catalog.list(owner, { kind: "skill", search: input.content.title });
    const fresh = await accountCreate(base, transport, input, token);
    const afterFresh = await catalog.list(owner, { kind: "skill", search: input.content.title });
    return { refused, fresh, refusedItems: afterRefusal.length, freshItems: afterFresh.length };
  });
}

async function accountCreate(base: URL, transport: string, input: unknown, token?: string) {
  const parsed = CreateCatalogSchema.parse(input);
  const headers = token ? { authorization: `Bearer ${token}` } : {};
  if (transport === "api") return (await accountPost(base, "catalog.create", input, token)).status;
  if (transport === "sdk") {
    const client = new TitanClient({ origin: base.origin, ...(token ? { token } : {}) });
    return client.call("catalog.create", parsed).then(
      () => 200,
      (error: unknown) => {
        if (!(error instanceof TitanClientError) || error.code !== "ACCESS_DENIED") throw error;
        return error.status;
      },
    );
  }
  const client = new Client({ name: "changed-access", version: "1" });
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL("/mcp", base), { requestInit: { headers } }),
    );
    const response = await client.callTool({ name: "catalog_create", arguments: parsed });
    if (!response.isError) return 200;
    if (!JSON.stringify(response.content).includes("ACCESS_DENIED"))
      throw new Error("Unexpected MCP failure");
    return 403;
  } finally {
    await client.close();
  }
}

export async function changedAccountBinding(transport: string) {
  return withAccounts(async (catalog, owner, base, issuer, members) => {
    const member = requiredMember(members, "editor");
    const create = catalog.create.bind(catalog);
    catalog.create = async (identity, input) => {
      catalog.create = create;
      await catalog.people.update(owner, {
        ...newPerson("editor", member.identityId),
        expectedRevision: member.revision,
        bindings: [],
      });
      return create(identity, input);
    };
    const status = await accountCreate(
      base,
      transport,
      {
        requestKey: crypto.randomUUID(),
        content: {
          kind: "skill",
          title: "Removed account write",
          instructions: "Check access.",
          dependencies: [],
        },
      },
      await issuer.sign("editor-account"),
    );
    const items = await catalog.list(
      { workspaceId: owner.workspaceId, identityId: member.identityId },
      { kind: "skill" },
    );
    return {
      status,
      items: items.length,
      active: (await catalog.people.read(owner, { identityId: member.identityId })).active,
    };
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
