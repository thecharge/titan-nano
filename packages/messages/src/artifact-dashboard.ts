import { ArtifactDashboard, ArtifactOperations, ArtifactStorageSettings } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const ArtifactDashboardMessages = {
  title: "Artifacts",
  register: "Register artifact folder",
  folder: "Local folder",
  limits: "File upload, download, preview, and deletion controls are not available yet.",
} as const;

export function artifactRootRow(id: string, scope: string, active: boolean): string {
  return `<li><a href="${ArtifactDashboard.href}${ArtifactDashboard.root}${id}">${id}</a> ${escapeDashboard(scope)}. ${active ? "Active" : "Inactive"}.</li>`;
}
export function artifactRow(id: string, name: string, mediaType: string, state: string): string {
  return `<li><a href="${ArtifactDashboard.href}${ArtifactDashboard.selected}${id}">${escapeDashboard(name)}</a> ${escapeDashboard(mediaType)}. ${escapeDashboard(state)}.</li>`;
}
export function artifactRootEditor(scope: string): string {
  return `<section aria-label="${ArtifactDashboardMessages.register}"><h3>${ArtifactDashboardMessages.register}</h3><p>Register a folder in the current ${escapeDashboard(scope)} space. Only current owners can approve folders. The server checks symbolic links, saved identities, and overlapping roots.</p><form method="post" action="/dashboard/${ArtifactOperations.registerRoot}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>${ArtifactDashboardMessages.folder}<input name="location" maxlength="${ArtifactStorageSettings.maximumRootLength}" required autocomplete="off"></label><button>${ArtifactDashboardMessages.register}</button></form></section>`;
}
export function artifactPanel(
  roots: string,
  files: string,
  detail: string,
  editor: string,
  rootAfter?: string,
  after?: string,
  search = "",
): string {
  return `<section aria-label="Artifacts"><h2>Artifacts</h2><p>${ArtifactDashboardMessages.limits}</p><h3>Registered folders</h3><ul>${roots}</ul>${rootAfter ? `<a href="${ArtifactDashboard.href}${ArtifactDashboard.rootsAfter}${rootAfter}">Next root page</a>` : ""}<h3>Files</h3><form method="get" action="/dashboard"><input type="hidden" name="view" value="${ArtifactDashboard.view}"><label>Search artifacts<input name="search"></label><button>Search artifacts</button></form><ul>${files}</ul>${after ? `<a href="${ArtifactDashboard.href}${ArtifactDashboard.after}${after}&amp;search=${encodeURIComponent(search)}">Next artifact page</a>` : ""}${detail}${editor}</section>`;
}
export function artifactFacts(title: string, facts: string, id?: string, revision = 1): string {
  return `<section aria-label="Artifact details"><h3>${escapeDashboard(title)}</h3><pre><code>${escapeDashboard(facts)}</code></pre>${id ? `<form method="get" action="/dashboard"><input type="hidden" name="view" value="${ArtifactDashboard.view}"><input type="hidden" name="id" value="${id}"><label>Revision<input name="revision" type="number" min="1" value="${revision}" required></label><button>Read revision</button></form>` : ""}</section>`;
}
