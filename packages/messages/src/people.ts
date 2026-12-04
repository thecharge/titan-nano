import { AccessRoles, PeopleOperations, PeopleSettings } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const PeopleMessages = {
  title: "People and access",
  me: "Read your current workspace membership.",
  read: "Read a workspace member. Only workspace owners can read other members.",
  list: "List workspace members. Only workspace owners can use this list.",
  update: "Change a workspace member with a saved version and a repeatable request key.",
  history:
    "Read saved versions of a workspace member. Only workspace owners can read this history.",
  events: "Read saved membership changes. Only workspace owners can read this stream.",
  ownerRequired: "Keep an active owner before changing this member.",
  bindingConflict: "This sign-in account is already assigned to another member.",
} as const;

export function peopleRow(
  id: string,
  name: string,
  role: string,
  active: boolean,
  revision: number,
): string {
  return `<li><a href="${PeopleSettings.href}${PeopleSettings.selected}${id}">${escapeDashboard(name)}</a> <span>${escapeDashboard(role)}. ${active ? "Active" : "Access removed"}. Version ${revision}.</span></li>`;
}

export function peoplePanel(
  name: string,
  role: string,
  rows: string,
  last: string | undefined,
  editor: string,
): string {
  return `<section aria-label="${PeopleMessages.title}"><h2>${PeopleMessages.title}</h2><p>You are ${escapeDashboard(name)}. Your role is ${escapeDashboard(role)}.</p><p>Only workspace owners can change members. Each save uses the version you read. Removing access takes effect on the next call or stream check.</p><p>Sign-in account links reserve an issuer and account name for one member. They do not enable sign-in by themselves.</p><ul>${rows}</ul>${last ? `<a href="${PeopleSettings.href}${PeopleSettings.next}${last}">Next page</a>` : ""}<a href="${PeopleSettings.href}">Add a member</a>${editor}</section>`;
}

export function peopleEditor(
  id: string = crypto.randomUUID(),
  name: string = PeopleSettings.empty,
  revision = 0,
  role = "reader",
  active = true,
  accounts = "[]",
): string {
  const roles = AccessRoles.map(
    (option) => `<option value="${option}"${option === role ? " selected" : ""}>${option}</option>`,
  ).join(PeopleSettings.empty);
  const bindings = escapeDashboard(accounts);
  return `<section aria-label="Member editor"><h3>${revision ? "Edit member" : "Add a member"}</h3><p>Member ID: <code>${id}</code>. Saved version: ${revision}.</p><form method="post" action="/dashboard/${PeopleOperations.update}"><input type="hidden" name="identityId" value="${id}"><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Name<input name="name" maxlength="${PeopleSettings.nameLength}" value="${escapeDashboard(name)}" required></label><label for="person-role">Role</label><select id="person-role" name="role">${roles}</select><label for="person-access">Access</label><select id="person-access" name="active"><option value="true"${!active ? "" : " selected"}>Active</option><option value="false"${!active ? " selected" : ""}>Remove access</option></select><label>Sign-in accounts (JSON)<textarea name="bindings" aria-describedby="binding-help" rows="6" required>${bindings}</textarea></label><p id="binding-help">Use an array of objects with issuer and subject fields. The issuer is the sign-in server URL. The subject is the account ID from that server. Do not enter tokens or passwords.</p><button>Save member</button></form></section>`;
}

export function personHistory(
  name: string,
  role: string,
  active: boolean,
  revision: number,
  bindings: string,
): string {
  return `<details><summary>Saved member version ${revision}</summary><p>${escapeDashboard(name)}. Role: ${escapeDashboard(role)}. ${active ? "Active" : "Access removed"}.</p><pre><code>${escapeDashboard(bindings)}</code></pre></details>`;
}
