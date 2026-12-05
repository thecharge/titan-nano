import {
  AuthOperations,
  AuthTools,
  McpToolName,
  OperationName,
  PeopleOperations,
  PeopleTools,
  RunOperations,
  RunTools,
  Support,
} from "@titan/constants";
import { z } from "zod";
import { AccessHistoryResultSchema, AccessResultSchema, AccessUpdateSchema } from "./auth.ts";
import { TemplateRenderResultSchema, TemplateRenderSchema } from "./authoring.ts";
import {
  CatalogRecordSchema,
  CreateCatalogSchema,
  DeleteCatalogSchema,
  ListCatalogSchema,
  ReadCatalogSchema,
  UpdateCatalogSchema,
} from "./catalog.ts";
import { ReadTelemetrySchema, TelemetryRowsSchema } from "./dashboard.ts";
import { DiscoveryInputSchema, DiscoveryResultSchema } from "./discovery.ts";
import { EventResultSchema, ReadEventsSchema } from "./events.ts";
import { AboutInputSchema, AboutResultSchema } from "./lifecycle.ts";
import {
  PeopleEventsSchema,
  PeopleListSchema,
  PeopleResultSchema,
  PersonHistorySchema,
  PersonReadSchema,
  PersonResultSchema,
  PersonUpdateSchema,
} from "./people.ts";
import {
  RunChangeSchema,
  RunClaimSchema,
  RunEventsSchema,
  RunFinishSchema,
  RunListResultSchema,
  RunListSchema,
  RunReadSchema,
  RunRenewSchema,
  RunResultSchema,
  RunStartSchema,
} from "./runs.ts";
import {
  SettingsChangeResultSchema,
  SettingsChangeSchema,
  SettingsHistoryInputSchema,
  SettingsHistoryResultSchema,
  SettingsReadResultSchema,
  SettingsReadSchema,
  SettingsUpdateSchema,
} from "./settings.ts";
import { SupportInputSchema, SupportResultSchema } from "./support.ts";
export const CatalogResultSchema = z.strictObject({ result: CatalogRecordSchema });
export const CatalogListResultSchema = z.strictObject({ result: z.array(CatalogRecordSchema) });
export const OperationSchemas = {
  [AuthOperations.read]: {
    toolName: AuthTools[AuthOperations.read],
    input: AboutInputSchema,
    output: AccessResultSchema,
  },
  [AuthOperations.update]: {
    toolName: AuthTools[AuthOperations.update],
    input: AccessUpdateSchema,
    output: AccessResultSchema,
  },
  [AuthOperations.history]: {
    toolName: AuthTools[AuthOperations.history],
    input: SettingsHistoryInputSchema,
    output: AccessHistoryResultSchema,
  },
  [PeopleOperations.me]: {
    toolName: PeopleTools[PeopleOperations.me],
    input: AboutInputSchema,
    output: PersonResultSchema,
  },
  [PeopleOperations.read]: {
    toolName: PeopleTools[PeopleOperations.read],
    input: PersonReadSchema,
    output: PersonResultSchema,
  },
  [PeopleOperations.list]: {
    toolName: PeopleTools[PeopleOperations.list],
    input: PeopleListSchema,
    output: PeopleResultSchema,
  },
  [PeopleOperations.update]: {
    toolName: PeopleTools[PeopleOperations.update],
    input: PersonUpdateSchema,
    output: PersonResultSchema,
  },
  [PeopleOperations.history]: {
    toolName: PeopleTools[PeopleOperations.history],
    input: PersonHistorySchema,
    output: PeopleResultSchema,
  },
  [PeopleOperations.events]: {
    toolName: PeopleTools[PeopleOperations.events],
    input: PeopleEventsSchema,
    output: EventResultSchema,
  },

  [OperationName.templateRender]: {
    toolName: McpToolName[OperationName.templateRender],
    input: TemplateRenderSchema,
    output: TemplateRenderResultSchema,
  },
  [Support.operation]: {
    toolName: Support.tool,
    input: SupportInputSchema,
    output: SupportResultSchema,
  },
  [RunOperations.events]: {
    toolName: RunTools[RunOperations.events],
    input: RunEventsSchema,
    output: EventResultSchema,
  },
  [RunOperations.start]: {
    toolName: RunTools[RunOperations.start],
    input: RunStartSchema,
    output: RunResultSchema,
  },
  [RunOperations.read]: {
    toolName: RunTools[RunOperations.read],
    input: RunReadSchema,
    output: RunResultSchema,
  },
  [RunOperations.list]: {
    toolName: RunTools[RunOperations.list],
    input: RunListSchema,
    output: RunListResultSchema,
  },
  [RunOperations.claim]: {
    toolName: RunTools[RunOperations.claim],
    input: RunClaimSchema,
    output: RunResultSchema,
  },
  [RunOperations.finish]: {
    toolName: RunTools[RunOperations.finish],
    input: RunFinishSchema,
    output: RunResultSchema,
  },
  [RunOperations.renew]: {
    toolName: RunTools[RunOperations.renew],
    input: RunRenewSchema,
    output: RunResultSchema,
  },
  [RunOperations.cancel]: {
    toolName: RunTools[RunOperations.cancel],
    input: RunChangeSchema,
    output: RunResultSchema,
  },

  [OperationName.capabilities]: {
    toolName: McpToolName[OperationName.capabilities],
    input: DiscoveryInputSchema,
    output: DiscoveryResultSchema,
  },
  [OperationName.settingsRead]: {
    toolName: McpToolName[OperationName.settingsRead],
    input: SettingsReadSchema,
    output: SettingsReadResultSchema,
  },
  [OperationName.settingsPreview]: {
    toolName: McpToolName[OperationName.settingsPreview],
    input: SettingsChangeSchema,
    output: SettingsChangeResultSchema,
  },
  [OperationName.settingsUpdate]: {
    toolName: McpToolName[OperationName.settingsUpdate],
    input: SettingsUpdateSchema,
    output: SettingsChangeResultSchema,
  },
  [OperationName.settingsHistory]: {
    toolName: McpToolName[OperationName.settingsHistory],
    input: SettingsHistoryInputSchema,
    output: SettingsHistoryResultSchema,
  },
  [OperationName.about]: {
    toolName: McpToolName[OperationName.about],
    input: AboutInputSchema,
    output: AboutResultSchema,
  },
  [OperationName.telemetryRead]: {
    toolName: McpToolName[OperationName.telemetryRead],
    input: ReadTelemetrySchema,
    output: z.strictObject({ result: TelemetryRowsSchema }),
  },
  [OperationName.create]: {
    toolName: McpToolName[OperationName.create],
    input: CreateCatalogSchema,
    output: CatalogResultSchema,
  },
  [OperationName.update]: {
    toolName: McpToolName[OperationName.update],
    input: UpdateCatalogSchema,
    output: CatalogResultSchema,
  },
  [OperationName.delete]: {
    toolName: McpToolName[OperationName.delete],
    input: DeleteCatalogSchema,
    output: CatalogResultSchema,
  },
  [OperationName.get]: {
    toolName: McpToolName[OperationName.get],
    input: ReadCatalogSchema,
    output: CatalogResultSchema,
  },
  [OperationName.list]: {
    toolName: McpToolName[OperationName.list],
    input: ListCatalogSchema,
    output: CatalogListResultSchema,
  },
  [OperationName.search]: {
    toolName: McpToolName[OperationName.search],
    input: ListCatalogSchema,
    output: CatalogListResultSchema,
  },
  [OperationName.skillsList]: {
    toolName: McpToolName[OperationName.skillsList],
    input: ListCatalogSchema,
    output: CatalogListResultSchema,
  },
  [OperationName.skillsRead]: {
    toolName: McpToolName[OperationName.skillsRead],
    input: ReadCatalogSchema,
    output: CatalogResultSchema,
  },
  [OperationName.eventsRead]: {
    toolName: McpToolName[OperationName.eventsRead],
    input: ReadEventsSchema,
    output: EventResultSchema,
  },
} as const;
