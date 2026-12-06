import { accountIssuer } from "./auth.ts";
import { newPerson, withPeople } from "./people.ts";

export async function savedAccessChange(mode: string) {
  return withPeople(async (catalog, owner) => {
    const request = { expectedRevision: 0, requestKey: "access-change", policy: { mode: "local" } };
    const saved = await catalog.access.update(owner, request);
    if (mode === "first") return saved;
    return catalog.access.update(owner, {
      ...request,
      expectedRevision: mode === "changed-retry" ? 1 : 0,
      requestKey: mode === "stale-revision" ? "another-change" : request.requestKey,
    });
  });
}

export async function provedAccessChange(mode: string) {
  return withPeople(async (catalog, owner) => {
    const issuer = await accountIssuer();
    await catalog.people.update(owner, {
      ...newPerson("owner", owner.identityId),
      bindings: [{ issuer: issuer.policy.issuer, subject: "owner-account" }],
    });
    const proof =
      mode === "missing"
        ? undefined
        : {
            issuer: mode === "issuer" ? "https://different.example/identity" : issuer.policy.issuer,
            subject: mode === "unbound" ? "another-account" : "owner-account",
            expiresAt:
              Date.now() + (mode === "expired" ? -1000 : mode === "longer" ? 120000 : 60000),
          };
    return catalog.access.update(
      owner,
      {
        expectedRevision: 0,
        requestKey: "prove-owner",
        policy: issuer.policy,
      },
      proof,
    );
  });
}
