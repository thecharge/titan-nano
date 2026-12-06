import { CatalogError } from "@titan/catalog";
import {
  AdapterLimits,
  ArtifactDashboard,
  ArtifactOperations,
  AuthOperations,
  Authoring,
  AuthSettings,
  AutomationLimits,
  CampaignLimits,
  CatalogKind,
  CatalogKinds,
  CatalogState,
  DashboardControlValues,
  DashboardNavGroups,
  DashboardSettings,
  Discovery,
  ErrorCode,
  ExecutorLimits,
  HookCheckCommands,
  IngestionLimits,
  Lifecycle,
  OperationName,
  OrgLimits,
  PeopleOperations,
  PeopleSettings,
  ProjectOperations,
  ProjectSettings,
  QaChecks,
  ReliabilityLimits,
  RunLimits,
  RunOperations,
  ServerSettings,
  SettingsControl,
  SpaceLimits,
  SpecLimits,
  SteeringLimits,
  Support,
  TextSymbol,
} from "@titan/constants";
import {
  AdapterMessages,
  ArtifactDashboardMessages,
  AuthMessages,
  AuthoringMessages,
  AutomationMessages,
  aboutTitle,
  CampaignMessages,
  DashboardMessages,
  dashboardAbout,
  dashboardCapabilities,
  dashboardCapability,
  dashboardCatalogBody,
  dashboardDetail,
  dashboardDraft,
  dashboardFailure,
  dashboardForm,
  dashboardKind,
  dashboardLink,
  dashboardLiveTelemetry,
  dashboardNavGroup,
  dashboardOverview,
  dashboardPage,
  dashboardPreview,
  dashboardQualityAssurance,
  dashboardQualityCard,
  dashboardRow,
  dashboardSignal,
  dashboardTelemetry,
  dashboardTemplateForm,
  ExecutorMessages,
  escapeDashboard,
  IngestionMessages,
  OrgMessages,
  PeopleMessages,
  ProjectMessages,
  projectSpaceBanner,
  ReliabilityMessages,
  RunMessages,
  SettingsMessages,
  SpaceMessages,
  SpecMessages,
  SteeringMessages,
  SupportMessages,
  supportForm,
  supportPreview,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  AboutResultSchema,
  CatalogListResultSchema,
  CatalogResultSchema,
  DashboardFormSchema,
  type DashboardQuery,
  DashboardQuerySchema,
  DiscoveryResultSchema,
  type Identity,
  type OperationDefinition,
  ProjectSelectionResultSchema,
  SupportResultSchema,
  TelemetryRowsSchema,
} from "@titan/types";
import { ZodError } from "zod";
import { accessPage, accessSubmit } from "./dashboard-access.ts";
import { artifactsPage, artifactsSubmit } from "./dashboard-artifacts.ts";
import { documentationPage } from "./dashboard-docs.ts";
import { peoplePage, peopleSubmit } from "./dashboard-people.ts";
import { projectSpaceName, projectsPage, projectsSubmit } from "./dashboard-projects.ts";
import { runsPage, runsSubmit } from "./dashboard-runs.ts";
import { settingsPage, settingsSubmit } from "./dashboard-settings.ts";
import { templateSubmit } from "./dashboard-templates.ts";
import { workspacePage, workspaceSubmit, workspaceTitle } from "./dashboard-workspace.ts";
import { invoke, findOperation as operation } from "./registry.ts";

export async function dashboard(
  request: Request,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  pageSize: number = DashboardSettings.page,
): Promise<Response> {
  const url = new URL(request.url);
  try {
    if (request.method === ServerSettings.post)
      return await submit(request, registry, identity, telemetry);
    const entries = [...url.searchParams].filter((entry) => entry[1] !== TextSymbol.Empty);
    if (new Set(entries.map(([name]) => name)).size !== entries.length)
      throw new Error(ErrorCode.invalid);
    const query = DashboardQuerySchema.parse(Object.fromEntries(entries));
    if (query.view === DashboardSettings.docs)
      await invoke(operation(registry, OperationName.list), identity, { limit: 1 }, telemetry);
    const selection = ProjectSelectionResultSchema.parse(
      await invoke(operation(registry, ProjectOperations.selection), identity, {}, telemetry),
    ).result;
    const content =
      projectSpaceBanner(
        await projectSpaceName(selection.projectId, registry, identity, telemetry),
      ) + (await pageContent(query, registry, identity, telemetry, pageSize));
    return html(
      dashboardPage(
        pageTitle(query),
        navigation(query),
        content,
        identity.workspaceId,
        identity.identityId,
      ),
    );
  } catch (error) {
    const code = dashboardErrorCode(error);
    const status =
      code === ErrorCode.internal
        ? ServerSettings.failure
        : code === ErrorCode.unavailable
          ? ServerSettings.unavailable
          : code === ErrorCode.denied
            ? ServerSettings.denied
            : code === ErrorCode.missing
              ? ServerSettings.missing
              : code === ErrorCode.conflict
                ? ServerSettings.conflict
                : ServerSettings.invalid;
    return html(
      dashboardPage(
        DashboardMessages.title,
        TextSymbol.Empty,
        dashboardFailure(code),
        identity.workspaceId,
        identity.identityId,
      ),
      status,
    );
  }
}

async function pageContent(
  query: DashboardQuery,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  pageSize: number,
): Promise<string> {
  if (query.view === DashboardSettings.overview)
    return dashboardOverview(ServerSettings.version, registry.length, QaChecks.length);
  const workspace = await workspacePage(query, registry, identity, telemetry);
  if (workspace !== null) return workspace;
  if (query.view === ArtifactDashboard.view)
    return artifactsPage(query, registry, identity, telemetry);
  if (query.view === AuthSettings.view) return accessPage(registry, identity, telemetry);
  if (query.view === ProjectSettings.view)
    return projectsPage(query, registry, identity, telemetry);
  return query.view === PeopleSettings.view
    ? await peoplePage(registry, identity, telemetry, query.id, query.after)
    : query.view === RunLimits.view
      ? await runsPage(registry, identity, telemetry, query.id, query.after)
      : query.view === Lifecycle.about
        ? await aboutPage(registry, identity, telemetry)
        : query.view === SettingsControl.view
          ? await settingsPage(registry, identity, telemetry, query.settingsSearch)
          : query.view === DashboardSettings.telemetry
            ? await signals(registry, identity, telemetry)
            : query.view === DashboardSettings.docs
              ? await documentationPage(query.doc)
              : await catalogPage(query, registry, identity, telemetry, pageSize);
}

function pageTitle(query: DashboardQuery): string {
  if (query.view === DashboardSettings.overview) return DashboardMessages.overview;
  const workspace = workspaceTitle(query.view);
  if (workspace !== null) return workspace;
  if (query.view === ArtifactDashboard.view) return ArtifactDashboardMessages.title;
  if (query.view === AuthSettings.view) return AuthMessages.title;
  if (query.view === ProjectSettings.view) return ProjectMessages.title;
  return query.view === PeopleSettings.view
    ? PeopleMessages.title
    : query.view === RunLimits.view
      ? RunMessages.title
      : query.view === Lifecycle.about
        ? aboutTitle
        : query.view === SettingsControl.view
          ? SettingsMessages.title
          : query.view === DashboardSettings.telemetry
            ? DashboardMessages.telemetry
            : query.view === DashboardSettings.docs
              ? DashboardMessages.docs
              : dashboardKind(query.kind);
}

function dashboardErrorCode(error: unknown): string {
  if (error instanceof CatalogError) return error.code;
  if (
    error instanceof ZodError ||
    error instanceof SyntaxError ||
    (error instanceof Error && error.message === ErrorCode.invalid)
  )
    return ErrorCode.invalid;
  return ErrorCode.internal;
}

function html(body: string, status: number = ServerSettings.success): Response {
  return new Response(body, {
    status,
    headers: {
      [DashboardSettings.contentType]: DashboardSettings.html,
      [DashboardSettings.cache]: DashboardSettings.noStore,
      [DashboardSettings.csp]: DashboardSettings.policy,
    },
  });
}

async function submit(
  request: Request,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<Response> {
  const url = new URL(request.url);
  if (
    request.headers.get(ServerSettings.origin) !== url.origin ||
    request.headers.get(DashboardSettings.contentType)?.split(DashboardSettings.separator)[0] !==
      DashboardSettings.form
  )
    throw new CatalogError(ErrorCode.denied, DashboardMessages.denied);
  const form = await request.formData();
  const name = url.pathname.slice(DashboardSettings.operationPrefix.length);
  const workspaceDestination = await workspaceSubmit(form, name, registry, identity, telemetry);
  if (workspaceDestination !== null)
    return new Response(null, {
      status: DashboardSettings.redirect,
      headers: { [DashboardSettings.location]: workspaceDestination },
    });
  if (name === ArtifactOperations.registerRoot) {
    const destination = await artifactsSubmit(form, registry, identity, telemetry);
    return new Response(null, {
      status: DashboardSettings.redirect,
      headers: { [DashboardSettings.location]: destination },
    });
  }
  if (
    [
      ProjectOperations.create,
      ProjectOperations.update,
      ProjectOperations.select,
      ProjectOperations.release,
    ].some((operation) => operation === name)
  ) {
    const destination = await projectsSubmit(form, name, registry, identity, telemetry);
    return new Response(null, {
      status: DashboardSettings.redirect,
      headers: { [DashboardSettings.location]: destination },
    });
  }
  if (name === AuthOperations.update) {
    const result = await accessSubmit(form, registry, identity, telemetry, url);
    return new Response(null, {
      status: DashboardSettings.redirect,
      headers: {
        [DashboardSettings.location]: result.destination,
        [AuthSettings.cookieHeader]: result.cookie,
      },
    });
  }
  if (name === PeopleOperations.update) {
    const destination = await peopleSubmit(form, registry, identity, telemetry);
    return new Response(null, {
      status: DashboardSettings.redirect,
      headers: { [DashboardSettings.location]: destination },
    });
  }
  if (name === Authoring.render)
    return html(
      dashboardPage(
        AuthoringMessages.renderTitle,
        navigation(DashboardQuerySchema.parse({ kind: CatalogKind.template })),
        await templateSubmit(form, registry, identity, telemetry),
        identity.workspaceId,
        identity.identityId,
      ),
    );
  if (name === Support.operation) {
    const result = SupportResultSchema.parse(
      await invoke(operation(registry, name), identity, Object.fromEntries(form), telemetry),
    ).result;
    return html(
      dashboardPage(
        SupportMessages.heading,
        navigation(DashboardQuerySchema.parse({ view: Lifecycle.about })),
        supportPreview(result.title, result.body, result.url, result.warning) + supportForm(),
        identity.workspaceId,
        identity.identityId,
      ),
    );
  }
  if (Object.values(RunOperations).some((operation) => operation === name)) {
    const destination = await runsSubmit(form, name, registry, identity, telemetry);
    return new Response(null, {
      status: DashboardSettings.redirect,
      headers: { [DashboardSettings.location]: destination },
    });
  }
  if (name === OperationName.settingsUpdate || name === OperationName.settingsPreview) {
    const result = await settingsSubmit(form, name, registry, identity, telemetry);
    if (name === OperationName.settingsPreview)
      return html(
        dashboardPage(
          SettingsMessages.title,
          navigation(DashboardQuerySchema.parse({ view: SettingsControl.view })),
          await settingsPage(registry, identity, telemetry, TextSymbol.Empty, result),
          identity.workspaceId,
          identity.identityId,
        ),
      );
    return new Response(null, {
      status: DashboardSettings.redirect,
      headers: { [DashboardSettings.location]: SettingsControl.href },
    });
  }
  if ([...form].length !== 1) throw new Error(ErrorCode.invalid);
  const input = DashboardFormSchema.parse(Object.fromEntries(form));
  const result = await invoke(
    operation(registry, name),
    identity,
    JSON.parse(input.payload),
    telemetry,
  );
  const record = CatalogResultSchema.parse(result).result;
  const destination = new URL(DashboardSettings.path, url.origin);
  destination.searchParams.set(DashboardSettings.kind, record.content.kind);
  if (record.state !== CatalogState.retired)
    destination.searchParams.set(DashboardSettings.id, record.id);
  return new Response(null, {
    status: DashboardSettings.redirect,
    headers: { [DashboardSettings.location]: destination.pathname + destination.search },
  });
}

function navigation(query: DashboardQuery): string {
  const catalogs = CatalogKinds.map((kind) =>
    dashboardLink(
      dashboardKind(kind),
      link({ ...query, kind, id: undefined, after: undefined, view: DashboardSettings.catalog }),
      query.view === DashboardSettings.catalog && query.kind === kind,
    ),
  );
  const authoring = dashboardNavGroup(
    DashboardNavGroups.authoring,
    dashboardLink(
      DashboardMessages.overview,
      DashboardSettings.overviewHref,
      query.view === DashboardSettings.overview,
    ) +
      catalogs.join(TextSymbol.Empty) +
      dashboardLink(
        ArtifactDashboardMessages.title,
        ArtifactDashboard.href,
        query.view === ArtifactDashboard.view,
      ),
  );
  const work = dashboardNavGroup(
    DashboardNavGroups.work,
    dashboardLink(RunMessages.title, RunLimits.href, query.view === RunLimits.view) +
      dashboardLink(
        CampaignMessages.title,
        CampaignLimits.href,
        query.view === CampaignLimits.view,
      ) +
      dashboardLink(SpecMessages.title, SpecLimits.href, query.view === SpecLimits.view) +
      dashboardLink(SpaceMessages.title, SpaceLimits.href, query.view === SpaceLimits.view) +
      dashboardLink(
        SteeringMessages.title,
        SteeringLimits.href,
        query.view === SteeringLimits.view,
      ),
  );
  const automation = dashboardNavGroup(
    DashboardNavGroups.automation,
    dashboardLink(
      AutomationMessages.title,
      AutomationLimits.href,
      query.view === AutomationLimits.view,
    ) +
      dashboardLink(
        ExecutorMessages.title,
        ExecutorLimits.href,
        query.view === ExecutorLimits.view,
      ) +
      dashboardLink(
        IngestionMessages.title,
        IngestionLimits.href,
        query.view === IngestionLimits.view,
      ) +
      dashboardLink(
        ReliabilityMessages.title,
        ReliabilityLimits.href,
        query.view === ReliabilityLimits.view,
      ),
  );
  const organization = dashboardNavGroup(
    DashboardNavGroups.organization,
    dashboardLink(
      ProjectMessages.title,
      ProjectSettings.href,
      query.view === ProjectSettings.view,
    ) +
      dashboardLink(PeopleMessages.title, PeopleSettings.href, query.view === PeopleSettings.view) +
      dashboardLink(AuthMessages.title, AuthSettings.href, query.view === AuthSettings.view) +
      dashboardLink(AdapterMessages.title, AdapterLimits.href, query.view === AdapterLimits.view) +
      dashboardLink(OrgMessages.title, OrgLimits.href, query.view === OrgLimits.view),
  );
  const system = dashboardNavGroup(
    DashboardNavGroups.system,
    dashboardLink(
      SettingsMessages.title,
      SettingsControl.href,
      query.view === SettingsControl.view,
    ) +
      dashboardLink(aboutTitle, Lifecycle.aboutView, query.view === Lifecycle.about) +
      dashboardLink(
        DashboardMessages.docs,
        DashboardSettings.docsHref,
        query.view === DashboardSettings.docs,
      ) +
      dashboardLink(
        DashboardMessages.telemetry,
        DashboardSettings.telemetryHref,
        query.view === DashboardSettings.telemetry,
      ),
  );
  return authoring + work + automation + organization + system;
}

function link(query: DashboardQuery): string {
  const url = new URL(DashboardSettings.path, DashboardSettings.baseOrigin);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url.pathname + url.search;
}

async function catalogPage(
  query: DashboardQuery,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  pageSize: number,
): Promise<string> {
  const selection = ProjectSelectionResultSchema.parse(
    await invoke(operation(registry, ProjectOperations.selection), identity, {}, telemetry),
  ).result;
  const result = await invoke(
    operation(registry, OperationName.list),
    identity,
    {
      kind: query.kind,
      search: query.search,
      after: query.after,
      limit: query.limit ?? pageSize,
      scope: query.scope,
      projectId: query.projectId,
    },
    telemetry,
  );
  const records = CatalogListResultSchema.parse(result).result;
  const rows = records
    .map((record) =>
      dashboardRow(
        record.content.title,
        record.content.kind,
        record.revision,
        record.id,
        record.digest,
        record.state,
        link({ ...query, id: record.id }),
        query.id === record.id,
      ),
    )
    .join(TextSymbol.Empty);
  const last = records.at(-1);
  const next =
    last !== undefined && records.length === (query.limit ?? pageSize)
      ? dashboardLink(DashboardMessages.next, link({ ...query, id: undefined, after: last.id }))
      : TextSymbol.Empty;
  const create = dashboardForm(
    OperationName.create,
    DashboardMessages.create,
    JSON.stringify(
      {
        requestKey: crypto.randomUUID(),
        deduplicate: false,
        content: {
          ...dashboardDraft(query.kind, identity.identityId, selection.projectId),
          access: { projectId: selection.projectId, readers: [] },
        },
      },
      null,
      DashboardSettings.indent,
    ),
  );
  const detail =
    query.id === undefined
      ? TextSymbol.Empty
      : await selected(query.id, registry, identity, telemetry);
  return dashboardCatalogBody(
    query.kind,
    query.search ?? TextSymbol.Empty,
    rows,
    next,
    create,
    detail,
    query.limit ?? pageSize,
    query.scope,
    query.projectId,
  );
}

async function selected(
  id: string,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const result = await invoke(operation(registry, OperationName.get), identity, { id }, telemetry);
  const record = CatalogResultSchema.parse(result).result;
  const guard = { id, expectedRevision: record.revision, requestKey: crypto.randomUUID() };
  const detail = dashboardDetail(
    JSON.stringify(record, null, DashboardSettings.indent),
    dashboardForm(
      OperationName.update,
      DashboardMessages.save,
      JSON.stringify(
        {
          ...guard,
          content: {
            ...record.content,
            access: record.content.access ?? { projectId: null, readers: [] },
          },
        },
        null,
        DashboardSettings.indent,
      ),
    ),
    dashboardForm(
      OperationName.delete,
      DashboardMessages.retire,
      JSON.stringify({ ...guard, requestKey: crypto.randomUUID() }, null, DashboardSettings.indent),
    ),
    dashboardPreview(JSON.stringify(record.content)),
  );
  return (
    detail +
    (record.content.kind === CatalogKind.template
      ? dashboardTemplateForm(JSON.stringify(record))
      : TextSymbol.Empty)
  );
}

async function signals(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const result = await invoke(
    operation(registry, OperationName.telemetryRead),
    identity,
    {},
    telemetry,
  );
  const records = TelemetryRowsSchema.parse(result.result);
  return dashboardTelemetry(
    records
      .map((record) =>
        dashboardSignal(
          record.signal,
          record.sequence,
          record.time,
          JSON.stringify(record.payload, null, DashboardSettings.indent),
        ),
      )
      .join(TextSymbol.Empty),
    telemetry.health().exportFailures,
  );
}

async function aboutPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const result = AboutResultSchema.parse(
    await invoke(operation(registry, OperationName.about), identity, {}, telemetry),
  ).result;
  const telemetryResult = TelemetryRowsSchema.parse(
    (
      await invoke(
        operation(registry, OperationName.telemetryRead),
        identity,
        { limit: DashboardSettings.page },
        telemetry,
      )
    ).result,
  );
  const capabilities = await capabilitySummary(registry, identity, telemetry);
  const latestSignal = telemetryResult[0]?.time ?? DashboardControlValues.noneRecorded;
  const qaCards = QaChecks.map((layer) =>
    dashboardQualityCard(layer.id, layer.commands, layer.tests, layer.limits),
  ).join(TextSymbol.Empty);
  return (
    dashboardAbout(
      escapeDashboard(result.version),
      escapeDashboard(result.dashboardUrl),
      escapeDashboard(result.status),
      escapeDashboard(result.checks.database.message),
      escapeDashboard(result.checks.activity.message),
    ) +
    dashboardLiveTelemetry(
      registry.length,
      capabilities.available,
      telemetryResult.length,
      escapeDashboard(latestSignal),
      telemetry.health().exportFailures,
    ) +
    dashboardQualityAssurance(QaChecks.length, HookCheckCommands.length, qaCards) +
    dashboardCapabilities(capabilities.rows) +
    supportForm()
  );
}

async function capabilitySummary(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
) {
  const rows: string[] = [];
  let available = 0;
  for (let offset = 0; offset < registry.length; offset += Discovery.limit) {
    const page = DiscoveryResultSchema.parse(
      await invoke(
        operation(registry, OperationName.capabilities),
        identity,
        { offset },
        telemetry,
      ),
    ).result;
    available += page.capabilities.filter((entry) => entry.available).length;
    rows.push(
      page.capabilities
        .map((entry) =>
          dashboardCapability(
            escapeDashboard(entry.tool),
            escapeDashboard(entry.description),
            entry.available,
          ),
        )
        .join(TextSymbol.Empty),
    );
  }
  return { rows: rows.join(TextSymbol.Empty), available };
}
