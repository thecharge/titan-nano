import { AccessRoles, ProjectOperations, ProjectSettings } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const ProjectMessages = {
  people:
    "Read names and project roles for current project members. Account sign-in links stay private.",
  title: "Projects and spaces",
  privateSpace: "Private space",
  usePrivate: "Use private space",
  closeConnection: "Close this connection",
  nextPage: "Next project page",
  nextMembers: "Next member page",
  nextConnections: "Next connection page",
  olderConnections: "Older connection choices",
  inaccessible: "Project access removed. Choose another space.",
  create: "Create a private project and become its first owner.",
  update: "Change a project name, members, or open state. Send the version you read.",
  read: "Read a project that you currently belong to.",
  list: "Find a page of your projects by name and open state.",
  history: "Read saved project versions that you could read then and can read now.",
  events: "Read or stream project changes that you can access.",
  selection: "Read the project selected for this harness connection.",
  select: "Select a project or your private space for this harness connection.",
  contexts: "List a page of your saved harness project connections.",
  contextHistory: "Read saved space choices for one of your harness connections.",
  release: "Close this harness project connection and clear its project selection.",
  contextCapacity: "Close an unused project connection before opening another one.",
  inactive: "This project is closed. Select another project or clear the current selection.",
  ownerRequired: "Keep an active project owner who can edit items.",
  invalidContext: "The project connection ID must be a UUID.",
} as const;

export function projectCreateForm(): string {
  return `<section class="panel" aria-label="Create project"><h2>Create project</h2><form class="project-form" method="post" action="/dashboard/${ProjectOperations.create}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Name<input name="name" maxlength="${ProjectSettings.nameLength}" required></label><label>Description<textarea name="description" maxlength="${ProjectSettings.descriptionLength}"></textarea></label><button>Create project</button></form></section>`;
}

export function projectMemberRow(id = "", role = "reader", name = ""): string {
  const options = [...AccessRoles, ProjectSettings.removed]
    .map(
      (value) => `<option value="${value}"${value === role ? " selected" : ""}>${value}</option>`,
    )
    .join("");
  return `<fieldset><legend>${id ? escapeDashboard(name) || "Project member" : "Add a member"}</legend><label>Member ID<input name="${ProjectSettings.memberIds}" value="${escapeDashboard(id)}"${id ? " readonly" : ""}></label><label>Project role<select name="${ProjectSettings.memberRoles}" aria-label="Project role">${options}</select></label></fieldset>`;
}

export function projectEditor(
  id: string,
  name: string,
  description: string,
  revision: number,
  active: boolean,
  members: string,
): string {
  return `<section class="panel" aria-label="Project editor"><h2>Edit project</h2><p>Saved version ${revision}. Project members do not gain access to private items. Share each item with named people or projects.</p><form class="project-form" method="post" action="/dashboard/${ProjectOperations.update}"><input type="hidden" name="id" value="${id}"><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Name<input name="name" value="${escapeDashboard(name)}" maxlength="${ProjectSettings.nameLength}" required></label><label>Description<textarea name="description" maxlength="${ProjectSettings.descriptionLength}">${escapeDashboard(description)}</textarea></label><label>Project state<select name="active" aria-label="Project state"><option value="true"${active ? " selected" : ""}>Open</option><option value="false"${active ? "" : " selected"}>Closed</option></select></label>${members}${projectMemberRow()}<button>Save project</button></form></section>`;
}

export function projectSelectionForm(
  id: string | null,
  revision: number,
  label: string,
  release = false,
  contextId?: string,
): string {
  const operation = release ? ProjectOperations.release : ProjectOperations.select;
  return `<form method="post" action="/dashboard/${operation}"><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}">${contextId ? `<input type="hidden" name="contextId" value="${escapeDashboard(contextId)}">` : ""}${release ? "" : `<input type="hidden" name="projectId" value="${id ?? ""}">`}<button>${escapeDashboard(label)}</button></form>`;
}

export function projectRow(id: string, name: string, active: boolean, selection: number): string {
  return `<li class="row"><a href="${ProjectSettings.href}${ProjectSettings.selected}${id}">${escapeDashboard(name)}</a><span class="tag">${active ? "Open" : "Closed"}</span>${active ? projectSelectionForm(id, selection, "Use this project") : ""}</li>`;
}

export function projectPanel(
  rows: string,
  controls: string,
  editor: string,
  next: string,
  search: string,
  active: string,
  canCreate: boolean,
): string {
  return `<section class="project-controls" aria-label="${ProjectMessages.title}"><p>Each browser or harness connection has its own selected space. Changing this connection does not move another connection.</p><div class="space-actions">${controls}</div><form class="filters" method="get" action="/dashboard"><input type="hidden" name="view" value="${ProjectSettings.view}"><label>Find projects<input name="search" value="${escapeDashboard(search)}" maxlength="${ProjectSettings.nameLength}"></label><label>Project state<select name="${ProjectSettings.activeQuery}" aria-label="Project state"><option value="">All states</option><option value="true"${active === "true" ? " selected" : ""}>Open</option><option value="false"${active === "false" ? " selected" : ""}>Closed</option></select></label><button>Find projects</button></form><ul class="project-list">${rows}</ul>${next}${editor}${canCreate ? projectCreateForm() : ""}</section>`;
}

export function projectSavedVersion(revision: number, name: string, members: string): string {
  return `<details><summary>Saved project version ${revision}</summary><p>${escapeDashboard(name)}</p><ul>${members}</ul></details>`;
}

export function projectMemberSummary(id: string, role: string): string {
  return `<li>${escapeDashboard(id)}: ${escapeDashboard(role)}</li>`;
}

export function projectSpaceBanner(name: string): string {
  return `<aside class="space-banner" aria-label="Current space"><p>Current space: <strong>${escapeDashboard(name)}</strong>.</p><a href="${ProjectSettings.href}">Change space</a></aside>`;
}

export function projectPeopleList(id: string, rows: string, search: string, next: string): string {
  return `<section class="panel" aria-label="Current project members"><h2>Current project members</h2><form class="filters" method="get" action="/dashboard"><input type="hidden" name="view" value="${ProjectSettings.view}"><input type="hidden" name="id" value="${escapeDashboard(id)}"><label>Find project members<input name="memberSearch" value="${escapeDashboard(search)}" maxlength="${ProjectSettings.nameLength}"></label><button>Find members</button></form><ul>${rows}</ul>${next}</section>`;
}

export function projectPersonSummary(
  id: string,
  name: string,
  role: string,
  active: boolean,
): string {
  return `<li><strong>${escapeDashboard(name)}</strong>: ${escapeDashboard(role)} (${active ? "active" : "inactive"}) <code>${escapeDashboard(id)}</code></li>`;
}
