export const peopleRoles = ["reader", "editor"];
export const peopleBinding = { issuer: "https://identity.example/first", subject: "same-subject" };
export const peopleBindings = [
  peopleBinding,
  { issuer: "https://identity.example/second", subject: "same-subject" },
];
export const allowedIdentityIssuers = [
  "https://identity.example/dex",
  "http://127.0.0.1:8123/identity",
];
export const refusedIdentityIssuers = [
  "http://identity.example/dex",
  "https://name:password@identity.example/dex",
  "https://identity.example/dex?key=value",
  "https://identity.example/dex#part",
];

export function newPerson(role = "reader", identityId: string = crypto.randomUUID()) {
  return {
    identityId,
    expectedRevision: 0,
    requestKey: crypto.randomUUID(),
    name: "Project member",
    role,
    active: true,
    bindings: [],
  };
}
