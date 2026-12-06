import type { Catalog } from "@titan/catalog";
import { CatalogError } from "@titan/catalog";
import {
  ApiContract,
  AuthOperations,
  CatalogKind,
  Discovery,
  ErrorCode,
  EventOperations,
  EventSettings,
  FeatureOperations,
  Lifecycle,
  OperationName,
  PeopleOperations,
  PlatformOperations,
  RunOperations,
  SdkSettings,
  ServerSettings,
  Support,
  VerificationOperations,
} from "@titan/constants";
import {
  AuthMessages,
  AuthoringMessages,
  CatalogMessages,
  DashboardMessages,
  DiscoveryMessages,
  EventMessages,
  LifecycleMessages,
  PeopleMessages,
  PlatformMessages,
  RunMessages,
  ServerMessages,
  SettingsMessages,
  SupportMessages,
  VerificationMessages,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  ApiErrorSchema,
  EventStreamBodySchema,
  type Identity,
  ListCatalogSchema,
  type OperationDefinition,
  type OperationHandler,
  type OperationResult,
  OperationSchemas,
  type TelemetryContext,
} from "@titan/types";
import { z } from "zod";
import { serverAbout } from "./about.ts";
import { artifactOperations } from "./artifact-operations.ts";
import { changeAccess } from "./auth.ts";
import {
  describeCapabilities,
  discoverCapabilities,
  generateSkillGuide,
  operationRoles,
  readControlManifest,
} from "./discovery.ts";
import { projectOperations } from "./project-operations.ts";
import { prepareSupport } from "./support.ts";
import { executeWorkflowChain } from "./workflow-executor.ts";
import { workspaceOperations } from "./workspace-operations.ts";

export function operations(
  catalog: Catalog,
  origin: () => string,
  telemetry: Telemetry,
): readonly OperationDefinition[] {
  const registry: readonly OperationHandler[] = [
    {
      name: OperationName.about,
      description: LifecycleMessages.about,
      ...OperationSchemas[OperationName.about],
      execute: (identity) => serverAbout(catalog, identity, origin(), telemetry),
    },
    {
      name: OperationName.capabilities,
      description: DiscoveryMessages.description,
      ...OperationSchemas[OperationName.capabilities],
      execute: (identity, input) =>
        discoverCapabilities(catalog, registry, identity, input, origin()),
    },
    {
      name: OperationName.capabilitiesDescribe,
      description: DiscoveryMessages.describeDescription,
      ...OperationSchemas[OperationName.capabilitiesDescribe],
      execute: (identity, input) =>
        describeCapabilities(catalog, registry, identity, input, origin()),
    },
    {
      name: PlatformOperations.controlManifest,
      description: PlatformMessages.controlManifest,
      ...OperationSchemas[PlatformOperations.controlManifest],
      execute: (identity) => readControlManifest(catalog, registry, identity),
    },
    {
      name: VerificationOperations.skillGuide,
      description: VerificationMessages.skillGuide,
      ...OperationSchemas[VerificationOperations.skillGuide],
      execute: (identity, input) => generateSkillGuide(catalog, registry, identity, input),
    },
    ...artifactOperations(catalog),
    ...projectOperations(catalog),
    ...workspaceOperations(catalog),
    {
      name: AuthOperations.read,
      description: AuthMessages.read,
      ...OperationSchemas[AuthOperations.read],
      execute: (identity) => catalog.access.read(identity),
    },
    {
      name: AuthOperations.update,
      description: AuthMessages.update,
      ...OperationSchemas[AuthOperations.update],
      execute: (identity, input) => changeAccess(catalog, identity, input),
    },
    {
      name: AuthOperations.history,
      description: AuthMessages.history,
      ...OperationSchemas[AuthOperations.history],
      execute: (identity, input) => catalog.access.history(identity, input),
    },
    {
      name: PeopleOperations.me,
      description: PeopleMessages.me,
      ...OperationSchemas[PeopleOperations.me],
      execute: (identity) => catalog.people.me(identity),
    },
    {
      name: PeopleOperations.read,
      description: PeopleMessages.read,
      ...OperationSchemas[PeopleOperations.read],
      execute: (identity, input) => catalog.people.read(identity, input),
    },
    {
      name: PeopleOperations.list,
      description: PeopleMessages.list,
      ...OperationSchemas[PeopleOperations.list],
      execute: (identity, input) => catalog.people.list(identity, input),
    },
    {
      name: PeopleOperations.update,
      description: PeopleMessages.update,
      ...OperationSchemas[PeopleOperations.update],
      execute: (identity, input) => catalog.people.update(identity, input),
    },
    {
      name: PeopleOperations.history,
      description: PeopleMessages.history,
      ...OperationSchemas[PeopleOperations.history],
      execute: (identity, input) => catalog.people.history(identity, input),
    },
    {
      name: PeopleOperations.events,
      description: PeopleMessages.events,
      ...OperationSchemas[PeopleOperations.events],
      execute: (identity, input) => catalog.people.events(identity, input),
    },

    {
      name: OperationName.templateRender,
      description: AuthoringMessages.render,
      ...OperationSchemas[OperationName.templateRender],
      execute: (identity, input) => catalog.render(identity, input),
    },
    {
      name: Support.operation,
      description: SupportMessages.description,
      ...OperationSchemas[Support.operation],
      execute: async (identity, input) => {
        await catalog.checkAccess(identity);
        return prepareSupport(input);
      },
    },
    {
      name: RunOperations.events,
      description: RunMessages.events,
      ...OperationSchemas[RunOperations.events],
      execute: (identity, input) => catalog.runs.events(identity, input),
    },
    {
      name: RunOperations.start,
      description: RunMessages.start,
      ...OperationSchemas[RunOperations.start],
      execute: (identity, input) => catalog.runs.start(identity, input),
    },
    {
      name: RunOperations.read,
      description: RunMessages.read,
      ...OperationSchemas[RunOperations.read],
      execute: (identity, input) => catalog.runs.read(identity, input),
    },
    {
      name: RunOperations.list,
      description: RunMessages.list,
      ...OperationSchemas[RunOperations.list],
      execute: (identity, input) => catalog.runs.list(identity, input),
    },
    {
      name: RunOperations.claim,
      description: RunMessages.claim,
      ...OperationSchemas[RunOperations.claim],
      execute: (identity, input) => catalog.runs.claim(identity, input),
    },
    {
      name: RunOperations.finish,
      description: RunMessages.finish,
      ...OperationSchemas[RunOperations.finish],
      execute: (identity, input) => catalog.runs.finish(identity, input),
    },
    {
      name: RunOperations.challenge,
      description: RunMessages.challenge,
      ...OperationSchemas[RunOperations.challenge],
      execute: (identity, input) => catalog.runs.challenge(identity, input),
    },
    {
      name: RunOperations.arbitrate,
      description: RunMessages.arbitrate,
      ...OperationSchemas[RunOperations.arbitrate],
      execute: (identity, input) => catalog.runs.arbitrate(identity, input),
    },
    {
      name: RunOperations.request,
      description: RunMessages.request,
      ...OperationSchemas[RunOperations.request],
      execute: (identity, input) => catalog.runs.request(identity, input),
    },
    {
      name: RunOperations.answer,
      description: RunMessages.answer,
      ...OperationSchemas[RunOperations.answer],
      execute: (identity, input) => catalog.runs.answer(identity, input),
    },
    {
      name: RunOperations.renew,
      description: RunMessages.renew,
      ...OperationSchemas[RunOperations.renew],
      execute: (identity, input) => catalog.runs.renew(identity, input),
    },
    {
      name: RunOperations.stop,
      description: RunMessages.stop,
      ...OperationSchemas[RunOperations.stop],
      execute: (identity, input) => catalog.runs.stop(identity, input),
    },
    {
      name: RunOperations.executeChain,
      description: RunMessages.executeChain,
      ...OperationSchemas[RunOperations.executeChain],
      execute: (identity, input) => executeWorkflowChain(catalog, identity, input),
    },
    {
      name: RunOperations.cancel,
      description: RunMessages.cancel,
      ...OperationSchemas[RunOperations.cancel],
      execute: (identity, input) => catalog.runs.cancel(identity, input),
    },
    {
      name: OperationName.settingsRead,
      description: SettingsMessages.read,
      ...OperationSchemas[OperationName.settingsRead],
      execute: (identity) => catalog.settings.read(identity),
    },
    {
      name: OperationName.settingsPreview,
      description: SettingsMessages.preview,
      ...OperationSchemas[OperationName.settingsPreview],
      execute: (identity, input) => catalog.settings.preview(identity, input),
    },
    {
      name: OperationName.settingsUpdate,
      description: SettingsMessages.update,
      ...OperationSchemas[OperationName.settingsUpdate],
      execute: (identity, input) => catalog.settings.update(identity, input),
    },
    {
      name: OperationName.settingsHistory,
      description: SettingsMessages.history,
      ...OperationSchemas[OperationName.settingsHistory],
      execute: (identity, input) => catalog.settings.history(identity, input),
    },
    {
      name: OperationName.telemetryRead,
      description: DashboardMessages.telemetryRead,
      ...OperationSchemas[OperationName.telemetryRead],
      execute: (identity, input) => catalog.telemetry(identity, input),
    },
    {
      name: OperationName.eventsRead,
      description: EventMessages.read,
      ...OperationSchemas[OperationName.eventsRead],
      execute: (identity, input) => catalog.events(identity, input),
    },
    {
      name: OperationName.create,
      description: ServerMessages.create,
      ...OperationSchemas[OperationName.create],
      execute: (identity, input) => catalog.create(identity, input),
    },
    {
      name: OperationName.update,
      description: ServerMessages.update,
      ...OperationSchemas[OperationName.update],
      execute: (identity, input) => catalog.update(identity, input),
    },
    {
      name: OperationName.delete,
      description: ServerMessages.delete,
      ...OperationSchemas[OperationName.delete],
      execute: (identity, input) => catalog.delete(identity, input),
    },
    {
      name: OperationName.get,
      description: ServerMessages.get,
      ...OperationSchemas[OperationName.get],
      execute: (identity, input) => catalog.get(identity, input),
    },
    {
      name: OperationName.list,
      description: ServerMessages.list,
      ...OperationSchemas[OperationName.list],
      execute: (identity, input) => catalog.list(identity, input),
    },
    {
      name: OperationName.search,
      description: ServerMessages.search,
      ...OperationSchemas[OperationName.search],
      execute: (identity, input) => catalog.list(identity, input),
    },
    {
      name: OperationName.skillsList,
      description: ServerMessages.skillsList,
      ...OperationSchemas[OperationName.skillsList],
      execute: (identity, input) =>
        catalog.list(identity, { ...ListCatalogSchema.parse(input), kind: CatalogKind.skill }),
    },
    {
      name: OperationName.skillsRead,
      description: ServerMessages.skillsRead,
      ...OperationSchemas[OperationName.skillsRead],
      execute: (identity, input) => readSkill(catalog, identity, input),
    },
  ];
  return registry.map((operation) => guarded(catalog, operation));
}

async function readSkill(catalog: Catalog, identity: Identity, input: unknown) {
  const record = await catalog.get(identity, input);
  if (record.content.kind !== CatalogKind.skill) {
    throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
  }
  return record;
}

export async function invoke(
  operation: OperationDefinition,
  identity: Identity,
  input: unknown,
  telemetry: Telemetry,
  traceContext?: TelemetryContext,
): Promise<OperationResult> {
  const execute = async () => {
    await operation.authorize(identity);
    await operation.admit(identity);
    const parsed = operation.input.parse(input);
    const result = await operation.execute(identity, parsed);
    return operation.output.parse({ result });
  };
  return telemetry.run(identity, operation.name, execute, traceContext);
}

export function findOperation(
  registry: readonly OperationDefinition[],
  name: string,
): OperationDefinition {
  const found = registry.find((entry) => entry.name === name);
  if (found === undefined) throw new Error(ErrorCode.missing);
  return found;
}

export function openapi(registry: readonly OperationDefinition[]) {
  return {
    openapi: ServerSettings.openapiVersion,
    info: { title: ServerMessages.title, version: ServerSettings.version },
    paths: {
      ...Object.fromEntries(registry.flatMap(operationPaths)),
      [Discovery.path]: {
        get: {
          operationId: Discovery.get,
          parameters: Object.entries(
            z.toJSONSchema(OperationSchemas[OperationName.capabilities].input).properties ?? {},
          ).map(([name, schema]) => ({ name, in: Discovery.query, required: false, schema })),
          description: DiscoveryMessages.description,
          responses: {
            [ServerSettings.responseCode]: {
              description: ServerMessages.success,
              content: {
                [ServerSettings.json]: {
                  schema: z.toJSONSchema(OperationSchemas[OperationName.capabilities].output),
                },
              },
            },
          },
        },
      },
      [Lifecycle.aboutPath]: {
        get: {
          operationId: Lifecycle.aboutGet,
          description: LifecycleMessages.about,
          responses: {
            [ServerSettings.responseCode]: {
              description: ServerMessages.success,
              content: {
                [ServerSettings.json]: {
                  schema: z.toJSONSchema(OperationSchemas[OperationName.about].output),
                },
              },
            },
          },
        },
      },
    },
  };
}

function operationPaths(operation: OperationDefinition) {
  const contract = {
    [ServerSettings.toolNames]: operation.toolName,
    description: operation.description,
    requestBody: {
      required: true,
      content: { [ServerSettings.json]: { schema: z.toJSONSchema(operation.input) } },
    },
    responses: {
      [SdkSettings.errorResponse]: {
        description: ServerMessages.failed,
        content: { [ServerSettings.json]: { schema: z.toJSONSchema(ApiErrorSchema) } },
      },
      [ServerSettings.responseCode]: {
        description: ServerMessages.success,
        content: {
          [ServerSettings.json]: { schema: z.toJSONSchema(operation.output) },
          ...(EventOperations.has(operation.name)
            ? { [EventSettings.media]: { schema: z.toJSONSchema(EventStreamBodySchema) } }
            : {}),
        },
      },
    },
  };
  return [false, true].map((legacy) => [
    (legacy ? ServerSettings.apiPrefix : ApiContract.prefix) + operation.name,
    {
      post: {
        operationId: operation.name + (legacy ? ApiContract.legacySuffix : ServerSettings.empty),
        deprecated: legacy,
        ...contract,
      },
    },
  ]);
}

function guarded(catalog: Catalog, operation: OperationHandler): OperationDefinition {
  const feature = FeatureOperations.find((rule) =>
    rule.operations.some((name) => name === operation.name),
  );
  return {
    ...operation,
    admit: async (identity) => {
      if (operation.name !== OperationName.about) await catalog.admission.consume(identity);
    },
    authorize: async (identity) => {
      await checkOperationAccess(catalog, identity, operation.name);
      if (feature && !(await catalog.settings.effective(identity))[feature.key])
        throw new CatalogError(ErrorCode.unavailable, ServerMessages.featureDisabled);
    },
  };
}

async function enforceRole(
  catalog: Catalog,
  identity: Identity,
  roles: readonly string[],
): Promise<void> {
  const role = await catalog.checkAccess(identity);
  if (!roles.some((allowed) => allowed === role))
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

async function checkOperationAccess(
  catalog: Catalog,
  identity: Identity,
  name: string,
): Promise<void> {
  try {
    await enforceRole(catalog, identity, operationRoles(name));
  } catch (error) {
    if (name !== OperationName.about || error instanceof CatalogError) throw error;
  }
}
