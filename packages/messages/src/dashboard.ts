import { escapeDashboard } from "./html.ts";

export { escapeDashboard } from "./html.ts";

import { Authoring, CatalogKind, ServerSettings } from "@titan/constants";
import { AuthoringMessages } from "./authoring.ts";
import { componentDraft, componentFields } from "./components.ts";
import { highlightDashboard } from "./markdown.ts";

export const DashboardMessages = {
  title: "Titan workspace",
  overview: "Overview",
  catalog: "Your workspace",
  telemetry: "Activity and logs",
  docs: "Documentation",
  docsUnavailable:
    "This guide is not ready. Its test has not passed, or its source has changed. Run the linked test to rebuild it.",
  create: "Create a draft",
  next: "Next page",
  save: "Save a new version",
  retire: "Archive this item",
  empty: "No matching items. Create a draft or change the search.",
  noTelemetry: "No activity matches this search. Check again after the next update.",
  denied: "Titan could not save this change. Check your access and the fields below.",
  telemetryRead: "Read recent activity, measurements, and logs in your workspace.",
} as const;

export function dashboardDraft(kind: string, identityId: string, projectId: string | null = null) {
  if (kind === CatalogKind.script)
    return {
      kind,
      schemaVersion: 1,
      title: AuthoringMessages.newScript,
      instructions: AuthoringMessages.scriptInstructions,
      language: "typescript",
      code: AuthoringMessages.scriptSource,
    };
  if (kind === CatalogKind.template)
    return {
      kind,
      schemaVersion: 1,
      title: AuthoringMessages.newTemplate,
      format: "markdown",
      body: AuthoringMessages.templateBody,
      fields: [{ key: "status", type: "string" }],
    };
  if (kind === CatalogKind.component) return componentDraft();
  if (kind === CatalogKind.skill)
    return {
      kind,
      title: "New skill",
      instructions: "Check the latest work and test results.",
      dependencies: [],
    };
  if (kind === CatalogKind.persona)
    return {
      kind,
      title: "New persona",
      objective: "Find a case where the proposed result fails.",
      skills: [],
    };
  if (kind === CatalogKind.workflow) return { kind, title: "New workflow", steps: [] };
  return {
    kind,
    title: "New knowledge",
    claim: "Write what you learned and link its source.",
    scope: projectId === null ? "user" : "project",
    ownerId: identityId,
    projectId,
    sources: [],
    trust: "unassessed",
  };
}

export function dashboardLink(label: string, href: string, current = false): string {
  return `<a href="${escapeDashboard(href)}"${current ? ' aria-current="page"' : ""}>${escapeDashboard(label)}</a>`;
}

export function dashboardNavGroup(label: string, links: string): string {
  return `<div class="nav-group">${escapeDashboard(label)}</div>${links}`;
}

export function dashboardPage(
  title: string,
  navigation: string,
  content: string,
  workspace: string,
  identity: string,
): string {
  const shortVersion = ServerSettings.version.split("+")[0] ?? ServerSettings.version;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeDashboard(title)} / Titan</title><link rel="stylesheet" href="/dashboard.css"><script src="/dashboard.js" defer></script></head><body><a class="skip" href="#content">Skip to content</a><div class="shell"><aside class="side"><div class="brand-row"><a class="brand" href="/dashboard?view=overview">titan/</a><span class="version-pill" title="${escapeDashboard(ServerSettings.version)}">v${escapeDashboard(shortVersion)}</span></div><p class="credit">by <a href="https://sndv.xyz" target="_blank" rel="noopener noreferrer">Radoslav Sandov</a></p><button type="button" class="menu-toggle" data-menu-toggle aria-controls="workspace-menu" aria-expanded="true"><svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg> Menu</button><nav id="workspace-menu" aria-label="Workspace">${navigation}</nav><p class="workspace-caption">Skills and knowledge stay in Titan.</p></aside><main id="content" tabindex="-1"><header class="top"><div><div class="eyebrow">Titan nano / v2</div><h1>${escapeDashboard(title)}</h1></div></header><details class="notice" aria-label="Delivery status"><summary>Local v2 runtime active. Read checks and open release items.</summary><p>These views persist drafts, runs, scripts, components, automations, schedules, campaigns, specs, problem boards, and telemetry in PostgreSQL. Saved knowledge has not been checked.</p><p>Physical macOS, Windows, live Kubernetes, TLS ingress, and legal review remain open before public release.</p></details>${dashboardLiveStatus()}${content}<footer><section aria-label="About"><strong>About</strong><p>titan/<br>by <a href="https://sndv.xyz" target="_blank" rel="noopener noreferrer">Radoslav Sandov</a></p></section><details><summary>Connection details</summary><dl><dt>Workspace</dt><dd>${escapeDashboard(workspace)}</dd><dt>User</dt><dd>${escapeDashboard(identity)}</dd><dt>Version</dt><dd>${escapeDashboard(ServerSettings.version)}</dd><dt>Loaded</dt><dd>${escapeDashboard(new Date().toISOString())}</dd></dl><p>Saved items stay on screen while you edit. Reload to read later changes.</p></details><a href="/openapi.json">API reference</a> / <a href="/dashboard?view=telemetry">Activity and logs</a></footer></main></div></body></html>`;
}

export function dashboardOverview(
  version: string,
  operationCount: number,
  qaLayerCount: number,
): string {
  const diagram = [
    "flowchart LR",
    '  K["Knowledge & Skills"] --> W["Workflows (DAG)"]',
    '  C["Components (APIs & MCPs)"] --> W',
    '  S["Scripts & Templates"] --> W',
    '  A["Automations & Schedules"] --> R["Workflow Runs & Tasks"]',
    "  W --> R",
    '  R --> B["Campaigns, Specs & Boards"]',
    '  B --> F["Multiplayer & MCP Federation"]',
  ].join("\n");
  return `<section class="panel" aria-label="How Titan works"><h2>How Titan v2 works</h2><p>Titan version <code>${escapeDashboard(version)}</code> runs ${operationCount} shared operations over HTTP, MCP, CLI, SDK, and this dashboard backed by PostgreSQL, with ${qaLayerCount} enforced quality and SAST layers.</p><div class="quick-actions"><a class="button" href="/dashboard?kind=workflow">Open Workflow Studio</a><a class="button secondary" href="/dashboard?view=adapters">Provider Blueprints</a><a class="button secondary" href="/dashboard?view=automations">Automations &amp; Schedules</a><a class="button secondary" href="/dashboard?view=orgs">MCP Federation</a><a class="button secondary" href="/dashboard?view=about">Telemetry &amp; QA</a></div><div class="mermaid" tabindex="0" role="img" aria-label="Titan architecture diagram">${escapeDashboard(diagram)}</div><details class="source"><summary>Diagram source</summary><pre tabindex="0"><code>${escapeDashboard(diagram)}</code></pre></details><div class="overview-grid"><article class="qa-card"><h3>1. Authoring building blocks</h3><p>Save versioned <a href="/dashboard?kind=knowledge">Knowledge</a>, <a href="/dashboard?kind=skill">Skills</a>, <a href="/dashboard?kind=persona">Personas</a>, <a href="/dashboard?kind=script">Scripts</a>, <a href="/dashboard?kind=template">Templates</a>, and <a href="/dashboard?kind=component">Components</a> (external HTTP APIs and external MCP servers).</p></article><article class="qa-card"><h3>2. Composable workflows</h3><p>Chain APIs, external MCP servers, scripts, templates, and harness skills into a directed acyclic graph in <a href="/dashboard?kind=workflow">Workflows</a>. Map upstream step outputs with <code>{{steps.key.output}}</code>.</p></article><article class="qa-card"><h3>3. Runs and tasks</h3><p>Start a pinned workflow in <a href="/dashboard?view=runs">Workflow runs</a>. Automated API, MCP, script, and template steps execute in order; harness tasks are claimed with leases and reviewed independently.</p></article><article class="qa-card"><h3>4. Automations and schedules</h3><p>Bind scripts, workflows, or harness jobs to cron, interval, or event triggers in <a href="/dashboard?view=automations">Automations</a>. Preview upcoming local and UTC runs, emulate dry runs, and inspect run history.</p></article><article class="qa-card"><h3>5. Multiplayer and boards</h3><p>Coordinate people and agents with <a href="/dashboard?view=campaigns">Campaigns</a>, <a href="/dashboard?view=specs">Specifications</a>, <a href="/dashboard?view=boards">Problem boards</a>, and <a href="/dashboard?view=steering">Live steering</a>.</p></article><article class="qa-card"><h3>6. Adapters and MCP federation</h3><p>Connect GitHub, GitLab, Jira, and Slack in <a href="/dashboard?view=adapters">Adapters</a>, register harness <a href="/dashboard?view=executors">Executors</a>, replay failed jobs in <a href="/dashboard?view=reliability">Recovery</a>, and federate Titan servers in <a href="/dashboard?view=orgs">Organizations</a>.</p></article></div></section>`;
}

export function dashboardCatalogBody(
  kind: string,
  search: string,
  rows: string,
  next: string,
  authoring: string,
  detail: string,
  limit = 20,
  scope?: string,
  projectId?: string,
): string {
  const creation = `<p class="muted">Name the item, add its content, then save. Advanced JSON is available for detailed edits.</p>${authoring}`;
  const createPanel = detail
    ? `<details class="panel create-panel"><summary>Create another draft</summary>${creation}</details>`
    : `<section class="panel"><h2>Create a draft</h2>${creation}</section>`;
  return `<form class="filters" method="get" action="/dashboard"><input type="hidden" name="kind" value="${escapeDashboard(kind)}"><label>Search titles<input name="search" value="${escapeDashboard(search)}" placeholder="Filter by title" maxlength="160"></label><label>Project ID<input name="projectId" value="${escapeDashboard(projectId ?? "")}" placeholder="All your visible projects"></label>${dashboardListFilters(kind, limit, scope)}<button type="submit">Search</button><a class="button secondary" href="/dashboard?kind=${escapeDashboard(kind)}">Clear</a></form><div class="layout"><section class="panel" aria-label="Saved items"><div class="top"><h2>${dashboardKind(kind)}</h2><span class="tag">Current items</span></div>${rows || `<p class="empty">${DashboardMessages.empty}</p>`}${next}</section><section aria-label="Authoring">${detail}${createPanel}</section></div>`;
}

export function dashboardRow(
  title: string,
  kind: string,
  revision: number,
  id: string,
  digest: string,
  state: string,
  href: string,
  selected = false,
): string {
  return `<article class="row${selected ? " selected" : ""}"><div class="row-heading"><h3>${dashboardLink(title, href, selected)}</h3><span class="tag">${escapeDashboard(state)}</span></div><p class="meta">${escapeDashboard(kind)} / version ${revision}</p><details class="record-details"><summary>Record details</summary><dl><dt>Item ID</dt><dd>${escapeDashboard(id)}</dd><dt>Content check (SHA-256)</dt><dd>${escapeDashboard(digest)}</dd></dl></details></article>`;
}

export function dashboardForm(operation: string, label: string, input: string): string {
  return `<form data-authoring method="post" action="/dashboard/${escapeDashboard(operation)}">${dashboardFields(input)}${Object.hasOwn(JSON.parse(input), "deduplicate") ? '<label><input type="checkbox" data-deduplicate> Reuse my exact copy if it exists</label>' : ""}${JSON.parse(input).content ? '<div class="content-preview article" data-content-preview aria-label="Draft preview"></div>' : ""}<details class="advanced"><summary>Advanced JSON</summary><label>${escapeDashboard(label)}<div class="json-editor"><textarea aria-label="${escapeDashboard(label)}" name="payload" required spellcheck="false" maxlength="262144">${escapeDashboard(input)}</textarea><pre class="json-preview" aria-hidden="true"><code>${highlightDashboard(input, "json")}</code></pre></div></label></details><div class="actions"><button type="submit">${escapeDashboard(label)}</button></div></form>`;
}

export function dashboardDetail(
  content: string,
  edit: string,
  retire: string,
  preview = "",
): string {
  return `<section class="panel" aria-label="Selected item"><h2>View and edit</h2><p class="muted">Titan checks which version you edited. Archiving keeps older versions for people who can read them.</p>${preview}<details><summary>Item JSON</summary><pre><code>${highlightDashboard(content, "json")}</code></pre></details><details><summary>Edit this draft</summary>${edit}</details><details><summary>Archive this item</summary>${retire}</details></section>`;
}

export function dashboardFailure(code: string): string {
  return `<section class="panel" role="alert"><h2>Request failed</h2><p>${DashboardMessages.denied}</p><pre>${escapeDashboard(code)}</pre><a class="button secondary" href="/dashboard">Return to your workspace</a></section>`;
}

export function dashboardTelemetry(rows: string, failures: number): string {
  return `<section class="panel"><h2>Activity updates</h2><p>Failed activity updates since Titan started: <strong>${failures}</strong></p><p class="muted">Some updates may still be waiting. Refresh this page to see the latest saved activity.</p></section><section class="panel"><h2>Recent activity</h2><p class="muted">This page shows up to 20 items from your workspace. Filters, cleanup settings, and links between related requests are not ready yet.</p>${rows || `<p class="empty">${DashboardMessages.noTelemetry}</p>`}</section>`;
}

export function dashboardSignal(
  signal: string,
  sequence: string,
  time: string,
  payload: string,
): string {
  return `<details><summary>${escapeDashboard(signal)} / ${escapeDashboard(sequence)} / ${escapeDashboard(time)}</summary><pre>${escapeDashboard(payload)}</pre></details>`;
}

export function dashboardDocGroup(label: string, links: string): string {
  return `<section class="doc-group"><h2>${escapeDashboard(label)}</h2><div class="doc-nav">${links}</div></section>`;
}

export function dashboardDocs(navigation: string, content: string): string {
  return `<section class="panel article" aria-label="Documentation"><div class="docs-status">These guides come from passing end-to-end tests with SHA-256 input and output receipts. External host release checks remain open.</div><nav class="doc-groups" aria-label="Guides">${navigation}</nav>${content}</section>`;
}
export function dashboardUnavailable(): string {
  return `<p role="status">${DashboardMessages.docsUnavailable}</p>`;
}
export function dashboardFields(input: string): string {
  const parsed = JSON.parse(input);
  if (!parsed.content) return "";
  return `<fieldset class="fields" disabled data-named-controls aria-label="Edit fields"><legend>Edit fields</legend>${Object.entries(
    parsed.content,
  )
    .filter(([name]) => !["kind", "ownerId", "trust", "schemaVersion"].includes(name))
    .map(([name, value]) => dashboardField(name, value))
    .join("")}</fieldset>`;
}
function dashboardField(name: string, value: unknown): string {
  if (name === "connection") return componentFields(JSON.stringify(value));
  const labels: Record<string, string> = {
    "dependency-licenses": "Check dependency licenses",
    "report-a-problem": "Report a problem or request a feature",
    claim: "Note",
    objective: "Goal",
    dependencies: "Skills to use first",
    sources: "Sources",
    code: "Script source",
    language: "Script language",
    body: "Template body",
    format: "Output format",
    fields: "Template fields",
  };
  const label = labels[name] ?? name[0]?.toUpperCase() + name.slice(1);
  if (
    Array.isArray(value) &&
    ["steps", "dependencies", "skills", "sources", "settings", "routes", "fields"].includes(name)
  )
    return `<fieldset data-array="${escapeDashboard(name)}"><legend>${escapeDashboard(label)}</legend><textarea hidden data-field="${escapeDashboard(name)}" data-value-type="json">${escapeDashboard(JSON.stringify(value))}</textarea><div data-array-rows>${dashboardArrayRows(name, JSON.stringify(value))}</div><button type="button" data-add-row>Add ${arrayItemName(name)}</button></fieldset>`;
  if (name === "access") {
    const access = JSON.parse(JSON.stringify(value));
    return `<fieldset><legend>Privacy and project</legend><p>Private unless you list readers or writers. Writers can edit content. Only the first author can change sharing or move the item.</p><label>Project ID<input data-access-project value="${escapeDashboard(access.projectId ?? "")}"></label><label>Reader user IDs, one per line<textarea data-access-readers>${escapeDashboard(access.readers.join("\n"))}</textarea></label><label>Writer user IDs, one per line<textarea data-access-writers>${escapeDashboard((access.writers ?? []).join("\n"))}</textarea></label><label>Reader project IDs, one per line<textarea data-access-reader-projects>${escapeDashboard((access.readerProjects ?? []).join("\n"))}</textarea></label><label>Writer project IDs, one per line<textarea data-access-writer-projects>${escapeDashboard((access.writerProjects ?? []).join("\n"))}</textarea></label><textarea hidden data-field="access" data-value-type="json">${escapeDashboard(JSON.stringify(access))}</textarea></fieldset>`;
  }
  if (name === "title")
    return `<label>Title<input data-field="title" data-value-type="text" aria-label="Title" maxlength="160" value="${escapeDashboard(String(value))}"></label>`;
  if (name === "format")
    return `<label>Output format<select data-field="format" data-value-type="text" aria-label="Output format">${Authoring.formats.map((format) => `<option value="${format}"${value === format ? " selected" : ""}>${format}</option>`).join("")}</select></label>`;
  if (name === "language")
    return `<label>Script language<input data-field="language" data-value-type="text" maxlength="64" value="${escapeDashboard(String(value))}"></label>`;
  if (name === "code")
    return `<label>Script source<textarea data-field="code" data-value-type="text" spellcheck="false" aria-label="Script source">${escapeDashboard(String(value))}</textarea></label>`;
  if (name === "scope")
    return `<label>Scope<select data-field="scope" data-value-type="text" aria-label="Scope"><option value="user"${value === "user" ? " selected" : ""}>Private</option><option value="project"${value === "project" ? " selected" : ""}>Project</option></select></label>`;
  if (name === "projectId")
    return `<label>Project ID (optional)<input data-field="projectId" data-value-type="nullable" aria-label="Project ID (optional)" value="${escapeDashboard(String(value ?? ""))}"></label>`;
  if (typeof value === "string")
    return `<div class="markdown-field"><label>${escapeDashboard(label)}<textarea data-field="${escapeDashboard(name)}" data-value-type="text" aria-label="${escapeDashboard(label)}">${escapeDashboard(value)}</textarea></label>${dashboardMarkdownToolbar()}</div>`;
  return `<label>${escapeDashboard(label)}<textarea data-field="${escapeDashboard(name)}" data-value-type="json" aria-label="${escapeDashboard(label)}">${escapeDashboard(JSON.stringify(value, null, 2))}</textarea></label>`;
}

function arrayItemName(name: string): string {
  const names: Record<string, string> = {
    steps: "step",
    sources: "source link",
    settings: "setting",
    routes: "route",
    fields: "field",
  };
  return names[name] ?? "saved item";
}

export function dashboardArrayRows(name: string, serialized: string): string {
  const rows = JSON.parse(serialized) as Record<string, unknown>[];
  return rows
    .map(
      (row, index) =>
        `<section class="array-row" data-array-row><h4>${name === "steps" ? "Step" : name === "settings" ? "Setting" : name === "routes" ? "Route" : name === "fields" ? "Field" : "Reference"} ${index + 1}</h4>${name === "fields" ? templateFields(row) : name === "steps" ? stepFields(row) : name === "sources" ? sourceFields(row) : name === "settings" ? settingFields(row) : name === "routes" ? routeFields(row) : referenceFields(row)}<button type="button" data-remove-row class="secondary">Remove ${arrayItemName(name)}</button></section>`,
    )
    .join("");
}
function builderInput(key: string, label: string, value: unknown): string {
  return `<label>${label}<input data-part="${key}" value="${escapeDashboard(String(value ?? ""))}"></label>`;
}
function templateFields(row: Record<string, unknown>): string {
  return (
    builderInput("key", "Field name", row.key) +
    `<label>Field type<select data-part="type" aria-label="Field type">${Authoring.fieldTypes.map((type) => `<option value="${type}"${row.type === type ? " selected" : ""}>${type}</option>`).join("")}</select></label>`
  );
}
function referenceFields(row: Record<string, unknown>): string {
  return (
    builderInput("id", "Item ID", row.id) +
    builderInput("revision", "Saved version", row.revision) +
    dashboardPicker("skill", "id", "revision")
  );
}
function stepFields(row: Record<string, unknown>): string {
  const stepKind = typeof row.stepKind === "string" ? row.stepKind : "harness";
  const skill = row.skill as Record<string, unknown> | undefined;
  const persona = row.persona as Record<string, unknown> | undefined;
  const component = row.component as Record<string, unknown> | undefined;
  const script = row.script as Record<string, unknown> | undefined;
  const template = row.template as Record<string, unknown> | undefined;
  const mapping =
    row.inputMapping && typeof row.inputMapping === "object"
      ? Object.entries(row.inputMapping as Record<string, unknown>)
          .map(([key, value]) => `${key}=${String(value)}`)
          .join("\n")
      : "";
  const kindOptions = [
    ["harness", "Harness skill step"],
    ["component", "API or MCP component"],
    ["script", "Saved script"],
    ["template", "Message template"],
  ]
    .map(
      ([value, label]) =>
        `<option value="${value}"${stepKind === value ? " selected" : ""}>${label}</option>`,
    )
    .join("");
  return (
    builderInput("key", "Step name", row.key) +
    `<label>Step kind<select data-part="stepKind" data-step-kind aria-label="Step kind">${kindOptions}</select></label>` +
    `<div class="step-section" data-step-section="harness"${stepKind === "harness" ? "" : " hidden"}>` +
    builderInput("skillId", "Skill ID", skill?.id) +
    builderInput("skillRevision", "Skill version", skill?.revision ?? 1) +
    dashboardPicker("skill", "skillId", "skillRevision") +
    builderInput("personaId", "Persona ID (optional)", persona?.id) +
    builderInput("personaRevision", "Persona version", persona?.revision) +
    dashboardPicker("persona", "personaId", "personaRevision") +
    `</div>` +
    `<div class="step-section" data-step-section="component"${stepKind === "component" ? "" : " hidden"}>` +
    builderInput("componentId", "Component ID", component?.id) +
    builderInput("componentRevision", "Component version", component?.revision ?? 1) +
    dashboardPicker("component", "componentId", "componentRevision") +
    builderInput("route", "Component route (optional)", row.route) +
    `</div>` +
    `<div class="step-section" data-step-section="script"${stepKind === "script" ? "" : " hidden"}>` +
    builderInput("scriptId", "Script ID", script?.id) +
    builderInput("scriptRevision", "Script version", script?.revision ?? 1) +
    dashboardPicker("script", "scriptId", "scriptRevision") +
    `</div>` +
    `<div class="step-section" data-step-section="template"${stepKind === "template" ? "" : " hidden"}>` +
    builderInput("templateId", "Template ID", template?.id) +
    builderInput("templateRevision", "Template version", template?.revision ?? 1) +
    dashboardPicker("template", "templateId", "templateRevision") +
    `</div>` +
    `<label>Input mapping (key=value, one per line)<textarea data-part="inputMapping" aria-label="Input mapping">${escapeDashboard(mapping)}</textarea></label>` +
    builderInput(
      "after",
      "Run after (step names, comma separated)",
      Array.isArray(row.after) ? row.after.join(", ") : "",
    ) +
    `<div class="step-studio-pills" data-after-pills role="group" aria-label="Toggle upstream steps"></div>`
  );
}
function parseInputMapping(raw: string | undefined): Record<string, string> | undefined {
  const entries = (raw ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): [string, string] | null => {
      const split = line.indexOf("=");
      return split > 0 ? [line.slice(0, split).trim(), line.slice(split + 1).trim()] : null;
    })
    .filter((entry): entry is [string, string] => entry !== null && entry[0].length > 0);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}
function buildStepRow(row: Record<string, string>) {
  const after = (row.after ?? "")
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean);
  const inputMapping = parseInputMapping(row.inputMapping);
  const mappingPart = inputMapping ? { inputMapping } : {};
  if (row.stepKind === "component")
    return {
      key: row.key,
      stepKind: "component",
      component: { id: row.componentId, revision: Number(row.componentRevision) || 1 },
      route: row.route || null,
      ...mappingPart,
      after,
    };
  if (row.stepKind === "script")
    return {
      key: row.key,
      stepKind: "script",
      script: { id: row.scriptId, revision: Number(row.scriptRevision) || 1 },
      ...mappingPart,
      after,
    };
  if (row.stepKind === "template")
    return {
      key: row.key,
      stepKind: "template",
      template: { id: row.templateId, revision: Number(row.templateRevision) || 1 },
      ...mappingPart,
      after,
    };
  return {
    key: row.key,
    skill: { id: row.skillId, revision: Number(row.skillRevision) },
    persona: row.personaId ? { id: row.personaId, revision: Number(row.personaRevision) } : null,
    ...mappingPart,
    after,
  };
}
export function dashboardArrayValue(name: string, rows: readonly Record<string, string>[]) {
  if (name === "fields") return rows.map((row) => ({ key: row.key, type: row.type }));
  if (name === "routes")
    return rows.map((row) => ({ key: row.key, target: row.target, description: row.description }));
  if (name === "settings")
    return rows.map((row) => ({
      key: row.key,
      value: row.value,
      secretRef: row.secretRef || null,
    }));
  if (name === "sources")
    return rows.map((row) => ({
      sourceId: row.sourceId,
      digest: row.digest,
      start: Number(row.start),
      end: Number(row.end),
    }));
  if (name !== "steps") return rows.map((row) => ({ id: row.id, revision: Number(row.revision) }));
  return rows.map(buildStepRow);
}
export function dashboardNewRow(name: string): string {
  if (name === "fields") return JSON.stringify({ key: "field", type: "string" });
  if (name === "settings") return JSON.stringify({ key: "setting", value: "", secretRef: null });
  if (name === "routes") return JSON.stringify({ key: "route", target: "", description: "" });
  if (name === "sources") return JSON.stringify({ sourceId: "", digest: "", start: 0, end: 1 });
  if (name === "steps")
    return JSON.stringify({
      key: "step",
      skill: { id: "", revision: 1 },
      persona: null,
      after: [],
    });
  return JSON.stringify({ id: "", revision: 1 });
}

function sourceFields(row: Record<string, unknown>): string {
  return (
    builderInput("sourceId", "Source ID", row.sourceId) +
    builderInput("digest", "Source file hash (SHA-256)", row.digest) +
    builderInput("start", "Start position", row.start) +
    builderInput("end", "End position", row.end)
  );
}

export function dashboardKind(kind: string): string {
  const labels: Record<string, string> = {
    "dependency-licenses": "Check dependency licenses",
    "report-a-problem": "Report a problem or request a feature",
    knowledge: "Knowledge",
    skill: "Skills",
    persona: "Personas",
    workflow: "Workflows",
    component: "Components",
    script: AuthoringMessages.scripts,
    template: AuthoringMessages.templates,
  };
  return labels[kind] ?? kind;
}

export function dashboardGuideName(id: string): string {
  const labels: Record<string, string> = {
    "component-authoring": "Configure scripts, API adapters, and MCP servers",
    "people-and-access": "People and access",
    "account-sign-in": "Account sign-in",
    "lease-formal-check": "Check the lease rule",
    "native-authoring": "Write scripts and message templates",
    "dependency-licenses": "Check dependency licenses",
    "report-a-problem": "Report a problem or request a feature",
    "installed-documentation": "Read installed guides",
    "workflow-runs": "Run workflows with connected harnesses",
    "composable-workflows": "Chain APIs, external MCP servers, scripts, and templates",
    "provider-adapters": "Connect GitHub, GitLab, Jira, Slack, and custom extensions",
    "automations-and-schedules": "Run automations, schedules, triggers, and dead-letter recovery",
    "multiplayer-and-federation": "Coordinate multiplayer reviews and multi-Titan MCP federation",
    "private-catalog-items": "Private items and exact copies",
    "dashboard-catalog": "Use the dashboard",
    "dashboard-interactions": "Editing and live changes",
    "dashboard-accessibility": "Keyboard and accessibility",
    "project-readme": "Project overview",
    "dashboard-performance": "Dashboard editing performance",
    "service-controls": "Feature switches and API versions",
    "capability-discovery": "Discover capabilities and check harness hooks",
    "harness-titan-mode": "Use Titan mode in a harness",
    "package-server-app": "Package: server-app",
    "package-types": "Package: types",
    "package-constants": "Package: constants",
    "package-config": "Package: config",
    "package-streams": "Package: streams",
    "package-storage": "Package: storage",
    "package-messages": "Package: messages",
    "package-sdk": "Package: sdk",
    "package-extension-kit": "Package: extension-kit",
    "package-adapter-github": "Package: adapter-github",
    "package-adapter-gitlab": "Package: adapter-gitlab",
    "package-adapter-jira": "Package: adapter-jira",
    "package-adapter-slack": "Package: adapter-slack",
    "package-catalog": "Package: catalog",
    "package-telemetry": "Package: telemetry",
    "package-server": "Package: server",
    "package-testing": "Package: testing",
    "project-spaces": "Project spaces",
    "quality-checks": "Quality and security checks (24 layers)",

    "workspace-settings": "Change workspace settings",
    "about-and-startup": "Start Titan and find its dashboard",
    "single-server-installation": "Install Titan",
    "single-server-preview": "Pack a preview",
    "local-catalog-command": "Run local commands",
    "local-server-build": "Build Titan",
    "local-container-commands": "Use containers",
    "catalog-event-replay": "Read saved events",
    "installed-sdk-consumer": "Use the SDK",
    "native-client-codex": "Use Codex",
    "native-client-claude": "Use Claude Code",
    "native-client-antigravity": "Use Antigravity",
    "dashboard-mutations": "Check dashboard tests",
  };
  return labels[id] ?? id;
}

export const DashboardLiveMessages = {
  previewLimited: "This draft is too large for a live preview. You can still edit and save it.",
  paused: "Live updates are paused. Your draft stays on screen.",
  resumed: "Live display resumed. Waiting for the next update.",
  selected: "Saved version selected.",
  searching: "Finding saved items.",
  connecting: "Connecting to saved changes.",
  connected: "Live connection to saved changes.",
  updated: "Saved changes received. Reload when you are ready.",
  retrying: "Connection lost. The page may be out of date. Reconnecting.",
  denied: "Live updates stopped. Check your access and reload.",
  pickerEmpty: "No matching items. Change the search.",
  pickerFailed: "Items could not be loaded. Try the search again.",
  pickerReady: "Choose a saved version below.",
  previewFailed: "Fix the fields or JSON to show this draft.",
} as const;
export function dashboardLiveStatus(): string {
  return `<section class="live-status" aria-label="Live updates"><p data-live-status role="status">${DashboardLiveMessages.connecting}</p><time data-live-time aria-live="off"></time><button type="button" class="secondary" data-live-pause aria-pressed="false">Pause live updates</button><button type="button" class="secondary" data-live-reload>Reload saved items</button></section>`;
}
export function dashboardMarkdownToolbar(): string {
  return `<span class="markdown-toolbar" role="group" aria-label="Markdown formatting">${[
    ["bold", "Bold"],
    ["italic", "Italic"],
    ["heading", "Heading"],
    ["list", "List"],
    ["code", "Code block"],
    ["link", "Link"],
  ]
    .map(
      ([key, text]) =>
        `<button type="button" class="secondary" data-markdown-action="${key}">${text}</button>`,
    )
    .join("")}</span>`;
}
export function dashboardPicker(kind: string, field: string, revision: string): string {
  return `<details data-picker data-kind="${escapeDashboard(kind)}" data-target="${escapeDashboard(field)}" data-revision="${escapeDashboard(revision)}"><summary>Choose a saved ${escapeDashboard(kind)}</summary><label>Filter saved items<input type="search" data-picker-query maxlength="160"></label><div class="picker-search"><button type="button" data-picker-search>Find items</button><button type="button" class="secondary" data-picker-next disabled>Next items</button></div><p class="picker-status" data-picker-status role="status"></p><div class="picker-results" data-picker-results></div></details>`;
}
export function dashboardPickerChoice(id: string, revision: number, title: string): string {
  return `<button type="button" class="secondary" data-picker-choice="${escapeDashboard(id)}" data-revision="${revision}">${escapeDashboard(title)} / version ${revision}</button>`;
}

export function dashboardDatalistOption(value: string, label: string): string {
  return `<option value="${escapeDashboard(value)}">${escapeDashboard(label)}</option>`;
}

function dashboardListFilters(kind: string, limit: number, scope?: string): string {
  return `<label>Items per page<input name="limit" type="number" min="1" max="100" value="${limit}"></label>${kind === CatalogKind.knowledge ? `<label>Knowledge space<select name="scope"><option value="">All allowed notes</option><option value="user"${scope === "user" ? " selected" : ""}>Private</option><option value="project"${scope === "project" ? " selected" : ""}>Project</option></select></label>` : ""}`;
}

function settingFields(row: Record<string, unknown>): string {
  return (
    builderInput("key", "Setting name", row.key) +
    builderInput("value", "Public value", row.value) +
    builderInput("secretRef", "Secret ID (optional)", row.secretRef)
  );
}
function routeFields(row: Record<string, unknown>): string {
  return (
    builderInput("key", "Route name", row.key) +
    builderInput("target", "Target operation", row.target) +
    builderInput("description", "Route description", row.description)
  );
}
