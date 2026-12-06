import { ProjectOperations, ProjectSettings } from "@titan/constants";
import { escapeDashboard } from "./html.ts";
import { projectSelectionForm } from "./projects.ts";

export function projectConnectionOption(id: string, name: string, selected: boolean): string {
  return `<option value="${escapeDashboard(id)}"${selected ? " selected" : ""}>${escapeDashboard(name)}</option>`;
}

export function projectConnectionRow(
  id: string,
  revision: number,
  active: boolean,
  space: string,
  options: string,
  current: boolean,
): string {
  return `<li><details><summary>${current ? "This connection" : "Harness connection"}: ${escapeDashboard(id.slice(0, 8))} - ${active ? "Open" : "Closed"}</summary><p>Connection ID: <code>${escapeDashboard(id)}</code></p><p>Saved space: ${escapeDashboard(space)}. Version ${revision}.</p><form class="project-form" method="post" action="/dashboard/${ProjectOperations.select}"><input type="hidden" name="contextId" value="${id}"><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Space<select name="projectId" aria-label="Space">${options}</select></label><p>The list shows private space and open projects on the current project page. Find another project above to change this list.</p><button>Save connection space</button></form>${active ? projectSelectionForm(null, revision, "Close connection", true, id) : ""}<a href="${ProjectSettings.href}&contextId=${id}">Read connection history</a></details></li>`;
}

export function projectConnectionsPanel(rows: string, next: string, history: string): string {
  return `<section class="project-controls panel" aria-label="Harness connections"><h2>Harness connections</h2><p>Each connection belongs to your account. Changing another connection takes effect on its next call. These controls do not grant access to another person's connection.</p><ul class="project-list">${rows}</ul>${next}${history}</section>`;
}

export function projectConnectionVersion(revision: number, space: string, active: boolean): string {
  return `<li>Version ${revision}: ${escapeDashboard(space)} - ${active ? "Open" : "Closed"}</li>`;
}

export function projectConnectionHistory(id: string, rows: string, next: string): string {
  return `<section aria-label="Connection history"><h3>Connection history</h3><p>Connection ID: <code>${escapeDashboard(id)}</code></p><ul>${rows}</ul>${next}</section>`;
}
