import {
  DashboardSettings,
  ErrorCode,
  ProjectOperations,
  ProjectSettings,
  TextSymbol,
} from "@titan/constants";
import {
  dashboardLink,
  ProjectMessages,
  projectConnectionHistory,
  projectConnectionOption,
  projectConnectionRow,
  projectConnectionsPanel,
  projectConnectionVersion,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  type DashboardQuery,
  type Identity,
  type OperationDefinition,
  type Project,
  ProjectContextsResultSchema,
  type ProjectSelection,
} from "@titan/types";
import { invoke } from "./registry.ts";

async function connections(
  operation: string,
  input: unknown,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
) {
  const handler = registry.find((entry) => entry.name === operation);
  if (!handler) throw new Error(ErrorCode.missing);
  return ProjectContextsResultSchema.parse(await invoke(handler, identity, input, telemetry))
    .result;
}

function spaceName(id: string | null, projects: readonly Project[]): string {
  if (id === null) return ProjectMessages.privateSpace;
  return projects.find((project) => project.id === id)?.name ?? id;
}

function connectionChoices(context: ProjectSelection, projects: readonly Project[]): string {
  const choices = projects.filter((project) => project.active);
  const missing =
    context.projectId !== null && !choices.some((project) => project.id === context.projectId);
  return (
    projectConnectionOption(
      TextSymbol.Empty,
      ProjectMessages.privateSpace,
      context.projectId === null,
    ) +
    (missing
      ? projectConnectionOption(
          context.projectId ?? TextSymbol.Empty,
          spaceName(context.projectId, projects),
          true,
        )
      : TextSymbol.Empty) +
    choices
      .map((project) =>
        projectConnectionOption(project.id, project.name, project.id === context.projectId),
      )
      .join(TextSymbol.Empty)
  );
}

function connectionPage(after: string, contextId?: string, before?: number): string {
  const query = new URLSearchParams({ view: ProjectSettings.view, contextAfter: after });
  if (contextId) query.set(ProjectSettings.contextField, contextId);
  if (before) query.set(ProjectSettings.contextBefore, String(before));
  const url = new URL(ProjectSettings.href, DashboardSettings.baseOrigin);
  url.search = query.toString();
  return url.pathname + url.search;
}

async function connectionHistory(
  query: DashboardQuery,
  projects: readonly Project[],
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  if (!query.contextId) return TextSymbol.Empty;
  const history = await connections(
    ProjectOperations.contextHistory,
    {
      contextId: query.contextId,
      before: query.contextBefore,
      limit: ProjectSettings.contextPage,
    },
    registry,
    identity,
    telemetry,
  );
  const last = history.at(-1);
  const next =
    last && history.length === ProjectSettings.contextPage
      ? dashboardLink(
          ProjectMessages.olderConnections,
          connectionPage(query.contextAfter ?? TextSymbol.Empty, query.contextId, last.revision),
        )
      : TextSymbol.Empty;
  return projectConnectionHistory(
    query.contextId,
    history
      .map((record) =>
        projectConnectionVersion(
          record.revision,
          spaceName(record.projectId, projects),
          record.active,
        ),
      )
      .join(TextSymbol.Empty),
    next,
  );
}

export async function projectConnectionsPage(
  query: DashboardQuery,
  projects: readonly Project[],
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const contexts = await connections(
    ProjectOperations.contexts,
    {
      after: query.contextAfter,
      limit: ProjectSettings.contextPage,
    },
    registry,
    identity,
    telemetry,
  );
  const rows = contexts
    .map((context) =>
      projectConnectionRow(
        context.contextId,
        context.revision,
        context.active,
        spaceName(context.projectId, projects),
        connectionChoices(context, projects),
        context.contextId === identity.contextId,
      ),
    )
    .join(TextSymbol.Empty);
  const last = contexts.at(-1);
  const next =
    last && contexts.length === ProjectSettings.contextPage
      ? dashboardLink(ProjectMessages.nextConnections, connectionPage(last.contextId))
      : TextSymbol.Empty;
  return projectConnectionsPanel(
    rows,
    next,
    await connectionHistory(query, projects, registry, identity, telemetry),
  );
}
