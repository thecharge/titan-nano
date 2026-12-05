import { expect, test } from "bun:test";
import { TitanClient } from "@titan/sdk";
import {
  accountCases,
  accountIssuer,
  accountPost,
  authAlgorithms,
  closedAccountStream,
  missingAccountTokens,
  requiredMember,
  signedMember,
  withAccounts,
} from "../../factories/auth.ts";
import { newPerson, withPeople } from "../../factories/people.ts";
import { withPeopleServer } from "../../factories/people-server.ts";

test.each(accountCases)(
  "uses distinct checked accounts: $algorithm $role",
  async ({ algorithm, role }) => {
    await withAccounts(async (_catalog, owner, base, issuer, members) => {
      const ownerClient = new TitanClient({ origin: base.origin, token: await issuer.sign() });
      expect((await ownerClient.call("people.me", {})).result.identityId).toBe(owner.identityId);
      const member = requiredMember(members, role);
      const token = await issuer.sign(`${member.role}-account`, {
        role: "owner",
        groups: ["owners"],
      });
      const client = new TitanClient({ origin: base.origin, token });
      expect((await client.call("people.me", {})).result.identityId).toBe(member.identityId);
      await expect(client.call("access.read", {})).rejects.toMatchObject({ code: "ACCESS_DENIED" });
      expect(await signedMember(base, token)).toMatchObject({
        identityId: member.identityId,
        role: member.role,
      });
    }, algorithm);
  },
);

test.each(missingAccountTokens)("refuses missing or invalid account access: %s", async (token) => {
  await withAccounts(async (_catalog, _owner, base) => {
    expect((await accountPost(base, "people.me", {}, token)).status).toBe(403);
    expect((await fetch(new URL("/capabilities", base))).status).toBe(403);
    expect((await fetch(new URL("/dashboard", base))).status).toBe(403);
  });
});

test.each(["reader", "editor"])("applies %s revocation to the next signed call", async (role) => {
  await withAccounts(async (catalog, owner, base, issuer, members) => {
    const member = requiredMember(members, role);
    const token = await issuer.sign(`${role}-account`);
    expect((await accountPost(base, "people.me", {}, token)).status).toBe(200);
    await catalog.people.update(owner, {
      ...newPerson(role, member.identityId),
      expectedRevision: 1,
      active: false,
      bindings: member.bindings,
    });
    expect((await accountPost(base, "people.me", {}, token)).status).toBe(403);
  });
});

test.each(["revoke", "demote"])("keeps the reachable local owner: %s", async (mode) => {
  await withPeople(async (catalog, owner) => {
    await catalog.people.update(owner, newPerson("owner"));
    await expect(
      catalog.people.update(owner, {
        ...newPerson(mode === "demote" ? "reader" : "owner", owner.identityId),
        active: mode !== "revoke",
      }),
    ).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
    await catalog.initializeOwner(owner, "Same installation");
  });
});

test.each(["missing-proof", "unbound-proof"])(
  "keeps local access after refused activation: %s",
  async (mode) => {
    await withPeopleServer(async (_catalog, _owner, base) => {
      const issuer = await accountIssuer();
      const client = new TitanClient({ origin: base.origin });
      await expect(
        client.call("access.update", {
          expectedRevision: 0,
          requestKey: crypto.randomUUID(),
          policy: issuer.policy,
          ...(mode === "unbound-proof" ? { proofToken: await issuer.sign() } : {}),
        }),
      ).rejects.toMatchObject({ code: "ACCESS_DENIED" });
      expect((await client.call("access.read", {})).result).toEqual({
        revision: 0,
        policy: { mode: "local" },
        ownerSubject: null,
      });
    });
  },
);

test.each(["revoke", "remove-account"])("keeps the proven owner account: %s", async (mode) => {
  await withAccounts(async (catalog, owner, _base, issuer) => {
    await catalog.people.update(owner, {
      ...newPerson("owner"),
      bindings: [{ issuer: issuer.policy.issuer, subject: "unproven-owner" }],
    });
    await expect(
      catalog.people.update(owner, {
        ...newPerson("owner", owner.identityId),
        expectedRevision: 1,
        active: mode !== "revoke",
        bindings:
          mode === "remove-account"
            ? []
            : [{ issuer: issuer.policy.issuer, subject: "owner-account" }],
      }),
    ).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
    expect(await catalog.people.me(owner)).toMatchObject({ active: true, revision: 1 });
  });
});

test.each(["revoke", "demote"])(
  "transfers access after proving the next owner: %s",
  async (mode) => {
    await withAccounts(async (catalog, owner, base, issuer) => {
      const other = await catalog.people.update(owner, {
        ...newPerson("owner"),
        bindings: [{ issuer: issuer.policy.issuer, subject: "next-owner" }],
      });
      const client = new TitanClient({ origin: base.origin, token: await issuer.sign() });
      const request = {
        expectedRevision: 1,
        requestKey: crypto.randomUUID(),
        policy: issuer.policy,
        proofToken: await issuer.sign("next-owner"),
      };
      const saved = await client.call("access.update", request);
      expect((await client.call("access.update", request)).result).toEqual(saved.result);
      expect(saved.result.ownerSubject).toBe("next-owner");
      await catalog.people.update(owner, {
        ...newPerson(mode === "demote" ? "reader" : "owner", owner.identityId),
        expectedRevision: 1,
        active: mode !== "revoke",
        bindings: [{ issuer: issuer.policy.issuer, subject: "owner-account" }],
      });
      await catalog.initializeOwner(owner, "Same installation after transfer");
      const next = new TitanClient({ origin: base.origin, token: await issuer.sign("next-owner") });
      expect((await next.call("people.me", {})).result.identityId).toBe(other.identityId);
      expect((await next.call("access.history", {})).result.map((item) => item.revision)).toEqual([
        2, 1,
      ]);
      await expect(
        catalog.initializeOwner(
          { workspaceId: owner.workspaceId, identityId: other.identityId },
          "Changed installation identity",
        ),
      ).rejects.toMatchObject({ code: "ACCESS_DENIED" });
    });
  },
);

test.each(authAlgorithms)(
  "rotates %s keys without retaining old account access",
  async (algorithm) => {
    await withAccounts(async (_catalog, _owner, base, issuer) => {
      const old = await issuer.sign();
      const rotated = await accountIssuer(algorithm);
      const client = new TitanClient({ origin: base.origin, token: old });
      await client.call("access.update", {
        expectedRevision: 1,
        requestKey: crypto.randomUUID(),
        policy: rotated.policy,
        proofToken: await rotated.sign(),
      });
      await expect(client.call("people.me", {})).rejects.toMatchObject({ code: "ACCESS_DENIED" });
      expect((await accountPost(base, "people.me", {}, await rotated.sign())).status).toBe(200);
    }, algorithm);
  },
);

test.each(["missing", "cross-origin"])(
  "refuses sign-in without the current origin: %s",
  async (mode) => {
    await withAccounts(async (_catalog, _owner, base, issuer) => {
      const response = await fetch(new URL("/login", base), {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          ...(mode === "cross-origin" ? { origin: "https://foreign.example" } : {}),
        },
        body: new URLSearchParams({ token: await issuer.sign() }),
      });
      expect(response.status).toBe(403);
      expect(response.headers.has("set-cookie")).toBe(false);
    });
  },
);

test.each(["reader", "editor"])("signs a %s in and out with a private cookie", async (role) => {
  await withAccounts(async (_catalog, _owner, base, issuer) => {
    const response = await fetch(new URL("/login", base), {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded", origin: base.origin },
      body: new URLSearchParams({ token: await issuer.sign(`${role}-account`) }),
    });
    expect(response.status).toBe(303);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("HttpOnly; SameSite=Strict");
    const headers = { cookie: cookie.split(";")[0] ?? "" };
    expect((await fetch(new URL("/dashboard", base), { headers })).status).toBe(200);
    const logout = await fetch(new URL("/logout", base), {
      method: "POST",
      redirect: "manual",
      headers: {
        ...headers,
        "content-type": "application/x-www-form-urlencoded",
        origin: base.origin,
      },
    });
    expect(logout.status).toBe(303);
    expect(logout.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});

test.each(["PUT", "DELETE"])("refuses unsupported sign-in methods: %s", async (method) => {
  await withPeopleServer(async (_catalog, _owner, base) => {
    const response = await fetch(new URL("/login", base), { method });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });
});

test.each(["Bearer", "bearer"])("accepts the %s authentication scheme", async (scheme) => {
  await withAccounts(async (_catalog, _owner, base, issuer) => {
    expect(
      (
        await fetch(new URL("/about", base), {
          headers: { authorization: `${scheme} ${await issuer.sign()}` },
        })
      ).status,
    ).toBe(200);
  });
});

test.each(["scheme", "duplicate-cookie"])(
  "refuses ambiguous account credentials: %s",
  async (mode) => {
    await withAccounts(async (_catalog, _owner, base, issuer) => {
      const token = await issuer.sign();
      const headers =
        mode === "scheme"
          ? { authorization: `Basic ${token}`, cookie: `titan_access=${token}` }
          : { cookie: `titan_access=${token}; titan_access=${token}` };
      expect((await fetch(new URL("/about", base), { headers })).status).toBe(403);
    });
  },
);

test.each(["expired", "revoked"])(
  "closes a live signed stream when its account is %s",
  async (mode) => {
    const result = await closedAccountStream(mode);
    expect(result.status).toBe(200);
    expect(result.first).toContain(": keepalive");
    expect(result.output).toContain("event: error");
  },
  10000,
);
