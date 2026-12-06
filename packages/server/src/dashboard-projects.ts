import { CatalogError } from "@titan/catalog";
import {
  AccessRole,
  DashboardSettings,
  ErrorCode,
  Limits,
  PeopleOperations,
  ProjectOperations,
  ProjectSettings,
  TextSymbol,
} from "@titan/constants";
import {
  dashboardLink,
  ProjectMessages,
  projectEditor,
  projectMemberRow,
  projectMemberSummary,
  projectPanel,
  projectPeopleList,
  projectPersonSummary,
  projectRow,
  projectSavedVersion,
  projectSelectionForm,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  type DashboardQuery,
  type Identity,
  type OperationDefinition,
  PersonResultSchema,
  type Project,
  ProjectContextReleaseFormSchema,
  ProjectContextSelectFormSchema,
  ProjectCreateSchema,
  ProjectDashboardFormSchema,
  ProjectMemberIdsFormSchema,
  ProjectMemberRolesFormSchema,
  ProjectPeopleResultSchema,
  type ProjectPerson,
  ProjectResultSchema,
  ProjectSelectionResultSchema,
  ProjectsResultSchema,
} from "@titan/types";
import { projectConnectionsPage } from "./dashboard-project-contexts.ts";
import { invoke } from "./registry.ts";

function find(registry: readonly OperationDefinition[], name: string): OperationDefinition {
  const operation = registry.find((entry) => entry.name === name);
  if (!operation) throw new Error(ErrorCode.missing);
  return operation;
}

export async function projectsPage(
  query: DashboardQuery,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const member = PersonResultSchema.parse(
    await invoke(find(registry, PeopleOperations.me), identity, {}, telemetry),
  ).result;
  const selection = ProjectSelectionResultSchema.parse(
    await invoke(find(registry, ProjectOperations.selection), identity, {}, telemetry),
  ).result;
  const projects = ProjectsResultSchema.parse(
    await invoke(
      find(registry, ProjectOperations.list),
      identity,
      {
        after: query.after,
        search: query.search,
        active:
          query.projectActive === undefined
            ? undefined
            : query.projectActive === ProjectSettings.booleanValues[0],
        limit: query.limit,
      },
      telemetry,
    ),
  ).result;
  const rows = projects
    .map((project) => projectRow(project.id, project.name, project.active, selection.revision))
    .join(TextSymbol.Empty);
  const controls =
    projectSelectionForm(null, selection.revision, ProjectMessages.usePrivate) +
    projectSelectionForm(null, selection.revision, ProjectMessages.closeConnection, true);
  const last = projects.at(-1);
  const next =
    last && projects.length === (query.limit ?? Limits.page)
      ? dashboardLink(ProjectMessages.nextPage, nextProjectPage(query, last.id))
      : TextSymbol.Empty;
  const page = projectPanel(
    rows,
    controls,
    query.id
      ? await projectDetail(
          query.id,
          query,
          registry,
          identity,
          telemetry,
          member.role !== AccessRole.reader,
        )
      : TextSymbol.Empty,
    next,
    query.search ?? TextSymbol.Empty,
    query.projectActive ?? TextSymbol.Empty,
    member.role !== AccessRole.reader,
  );
  return page + (await projectConnectionsPage(query, projects, registry, identity, telemetry));
}

function nextProjectPage(query: DashboardQuery, id: string): string {
  const url = new URL(ProjectSettings.href, DashboardSettings.baseOrigin);
  for (const [key, value] of Object.entries({
    search: query.search,
    projectActive: query.projectActive,
    limit: query.limit,
    after: id,
  }))
    if (value !== undefined) url.searchParams.set(key, String(value));
  return url.pathname + url.search;
}

export async function projectSpaceName(
  id: string | null,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  if (id === null) return ProjectMessages.privateSpace;
  try {
    return ProjectResultSchema.parse(
      await invoke(find(registry, ProjectOperations.read), identity, { id }, telemetry),
    ).result.name;
  } catch (error) {
    if (error instanceof CatalogError && error.code === ErrorCode.missing)
      return ProjectMessages.inaccessible;
    throw error;
  }
}

async function projectDetail(
  id: string,
  query: DashboardQuery,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  canWrite: boolean,
): Promise<string> {
  const project = ProjectResultSchema.parse(
    await invoke(find(registry, ProjectOperations.read), identity, { id }, telemetry),
  ).result;
  const history = ProjectsResultSchema.parse(
    await invoke(find(registry, ProjectOperations.history), identity, { id }, telemetry),
  ).result;
  const page = ProjectPeopleResultSchema.parse(
    await invoke(
      find(registry, ProjectOperations.people),
      identity,
      {
        id,
        search: query.memberSearch,
        after: query.memberAfter,
        limit: ProjectSettings.memberPage,
      },
      telemetry,
    ),
  ).result;
  const last = page.at(-1);
  const next =
    last && page.length === ProjectSettings.memberPage
      ? dashboardLink(
          ProjectMessages.nextMembers,
          nextMemberPage(id, last.identityId, query.memberSearch),
        )
      : TextSymbol.Empty;
  const owner = project.members.some(
    (member) => member.identityId === identity.identityId && member.role === AccessRole.owner,
  );
  const people =
    owner && canWrite
      ? ProjectPeopleResultSchema.parse(
          await invoke(find(registry, ProjectOperations.people), identity, { id }, telemetry),
        ).result
      : page;
  return (
    projectPeopleList(
      id,
      page
        .map((person) =>
          projectPersonSummary(person.identityId, person.name, person.role, person.active),
        )
        .join(TextSymbol.Empty),
      query.memberSearch ?? TextSymbol.Empty,
      next,
    ) +
    (owner && canWrite ? editProject(project, people) : TextSymbol.Empty) +
    history
      .map((version) =>
        projectSavedVersion(
          version.revision,
          version.name,
          version.members
            .map((member) => projectMemberSummary(member.identityId, member.role))
            .join(TextSymbol.Empty),
        ),
      )
      .join(TextSymbol.Empty)
  );
}

function nextMemberPage(id: string, after: string, search?: string): string {
  const query = new URLSearchParams({ view: ProjectSettings.view, id, memberAfter: after });
  if (search) query.set(ProjectSettings.memberSearch, search);
  const url = new URL(ProjectSettings.href, DashboardSettings.baseOrigin);
  url.search = query.toString();
  return url.pathname + url.search;
}

function editProject(project: Project, people: readonly ProjectPerson[]): string {
  return projectEditor(
    project.id,
    project.name,
    project.description,
    project.revision,
    project.active,
    project.members
      .map((member) =>
        projectMemberRow(
          member.identityId,
          member.role,
          people.find((person) => person.identityId === member.identityId)?.name,
        ),
      )
      .join(TextSymbol.Empty),
  );
}

function projectMembers(form: FormData) {
  const ids = ProjectMemberIdsFormSchema.parse(form.getAll(ProjectSettings.memberIds));
  const roles = ProjectMemberRolesFormSchema.parse(form.getAll(ProjectSettings.memberRoles));
  if (ids.length !== roles.length) throw new Error(ErrorCode.invalid);
  return ids.flatMap((identityId, index) =>
    !identityId || roles[index] === ProjectSettings.removed
      ? []
      : [{ identityId, role: roles[index] }],
  );
}

export async function projectsSubmit(
  form: FormData,
  name: string,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const fields = [...form.keys()].filter(
    (key) => key !== ProjectSettings.memberIds && key !== ProjectSettings.memberRoles,
  );
  if (new Set(fields).size !== fields.length) throw new Error(ErrorCode.invalid);
  const values = Object.fromEntries(
    [...form].filter(
      ([key]) => key !== ProjectSettings.memberIds && key !== ProjectSettings.memberRoles,
    ),
  );
  if (name === ProjectOperations.select || name === ProjectOperations.release) {
    const schema =
      name === ProjectOperations.select
        ? ProjectContextSelectFormSchema
        : ProjectContextReleaseFormSchema;
    const { contextId, ...input } = schema.parse(values);
    await invoke(
      find(registry, name),
      contextId ? { ...identity, contextId } : identity,
      input,
      telemetry,
    );
    return ProjectSettings.href;
  }
  const input =
    name === ProjectOperations.create
      ? ProjectCreateSchema.parse(values)
      : ProjectDashboardFormSchema.parse(values);
  const record = ProjectResultSchema.parse(
    await invoke(
      find(registry, name),
      identity,
      name === ProjectOperations.create
        ? input
        : {
            ...input,
            members: projectMembers(form),
            active:
              Reflect.get(input, ProjectSettings.activeField) === ProjectSettings.booleanValues[0],
          },
      telemetry,
    ),
  ).result;
  return ProjectSettings.href + ProjectSettings.selected + record.id;
}
