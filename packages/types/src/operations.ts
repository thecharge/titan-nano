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
import { AdapterOperationSchemas } from "./adapters.ts";
import { ArtifactOperationSchemas } from "./artifact-operations.ts";
import { ArtifactTransferOperationSchemas } from "./artifact-transfers.ts";
import { AccessHistoryResultSchema, AccessResultSchema, AccessUpdateSchema } from "./auth.ts";
import { TemplateRenderResultSchema, TemplateRenderSchema } from "./authoring.ts";
import { AutomationOperationSchemas } from "./automations.ts";
import { CalibrationOperationSchemas } from "./calibration.ts";
import { CampaignOperationSchemas } from "./campaigns.ts";
import {
  CatalogRecordSchema,
  CreateCatalogSchema,
  DeleteCatalogSchema,
  ListCatalogSchema,
  ReadCatalogSchema,
  UpdateCatalogSchema,
} from "./catalog.ts";
import { ComponentRuntimeOperationSchemas } from "./component-runtime.ts";
import { ReadTelemetrySchema, TelemetryRowsSchema } from "./dashboard.ts";
import { DemandOperationSchemas } from "./demands.ts";
import {
  CapabilityDescribeInputSchema,
  CapabilityDescribeResultSchema,
  DiscoveryInputSchema,
  DiscoveryResultSchema,
} from "./discovery.ts";
import { EventResultSchema, ReadEventsSchema } from "./events.ts";
import { ExecutorOperationSchemas } from "./executors.ts";
import { ExtensionOperationSchemas } from "./extensions.ts";
import { FederationOperationSchemas } from "./federation.ts";
import { IngestionOperationSchemas } from "./ingestion.ts";
import { AboutInputSchema, AboutResultSchema } from "./lifecycle.ts";
import { OrgOperationSchemas } from "./organizations.ts";
import {
  PeopleEventsSchema,
  PeopleListSchema,
  PeopleResultSchema,
  PersonHistorySchema,
  PersonReadSchema,
  PersonResultSchema,
  PersonUpdateSchema,
} from "./people.ts";
import { PlatformOperationSchemas } from "./platform.ts";
import { ProjectOperationSchemas } from "./projects.ts";
import { ReliabilityOperationSchemas } from "./reliability.ts";
import {
  RunAnswerSchema,
  RunArbitrateSchema,
  RunChallengeSchema,
  RunChangeSchema,
  RunClaimSchema,
  RunEventsSchema,
  RunExecuteChainSchema,
  RunFinishSchema,
  RunListResultSchema,
  RunListSchema,
  RunReadSchema,
  RunRenewSchema,
  RunRequestSchema,
  RunResultSchema,
  RunStartSchema,
  RunStoppedResultSchema,
  RunStopSchema,
} from "./runs.ts";
import { ScriptExecutionOperationSchemas } from "./scripts.ts";
import {
  SettingsChangeResultSchema,
  SettingsChangeSchema,
  SettingsHistoryInputSchema,
  SettingsHistoryResultSchema,
  SettingsReadResultSchema,
  SettingsReadSchema,
  SettingsUpdateSchema,
} from "./settings.ts";
import { SpaceOperationSchemas } from "./spaces.ts";
import { SpecOperationSchemas } from "./specs.ts";
import { SteeringOperationSchemas } from "./steering.ts";
import { SupportInputSchema, SupportResultSchema } from "./support.ts";
import { UpgradeOperationSchemas } from "./upgrades.ts";
import { VerificationOperationSchemas } from "./verification.ts";
export const CatalogResultSchema = z.strictObject({ result: CatalogRecordSchema });
export const CatalogListResultSchema = z.strictObject({ result: z.array(CatalogRecordSchema) });
const CoreOperationSchemas = {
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
  [RunOperations.challenge]: {
    toolName: RunTools[RunOperations.challenge],
    input: RunChallengeSchema,
    output: RunResultSchema,
  },
  [RunOperations.arbitrate]: {
    toolName: RunTools[RunOperations.arbitrate],
    input: RunArbitrateSchema,
    output: RunResultSchema,
  },
  [RunOperations.request]: {
    toolName: RunTools[RunOperations.request],
    input: RunRequestSchema,
    output: RunResultSchema,
  },
  [RunOperations.answer]: {
    toolName: RunTools[RunOperations.answer],
    input: RunAnswerSchema,
    output: RunResultSchema,
  },
  [RunOperations.renew]: {
    toolName: RunTools[RunOperations.renew],
    input: RunRenewSchema,
    output: RunResultSchema,
  },
  [RunOperations.stop]: {
    toolName: RunTools[RunOperations.stop],
    input: RunStopSchema,
    output: RunStoppedResultSchema,
  },
  [RunOperations.executeChain]: {
    toolName: RunTools[RunOperations.executeChain],
    input: RunExecuteChainSchema,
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
  [OperationName.capabilitiesDescribe]: {
    toolName: McpToolName[OperationName.capabilitiesDescribe],
    input: CapabilityDescribeInputSchema,
    output: CapabilityDescribeResultSchema,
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

export type OperationSchemaMap = typeof AdapterOperationSchemas &
  typeof ArtifactOperationSchemas &
  typeof ArtifactTransferOperationSchemas &
  typeof AutomationOperationSchemas &
  typeof CalibrationOperationSchemas &
  typeof CampaignOperationSchemas &
  typeof ComponentRuntimeOperationSchemas &
  typeof DemandOperationSchemas &
  typeof ExecutorOperationSchemas &
  typeof ExtensionOperationSchemas &
  typeof FederationOperationSchemas &
  typeof IngestionOperationSchemas &
  typeof OrgOperationSchemas &
  typeof PlatformOperationSchemas &
  typeof ProjectOperationSchemas &
  typeof ReliabilityOperationSchemas &
  typeof ScriptExecutionOperationSchemas &
  typeof SpaceOperationSchemas &
  typeof SpecOperationSchemas &
  typeof SteeringOperationSchemas &
  typeof UpgradeOperationSchemas &
  typeof VerificationOperationSchemas &
  typeof CoreOperationSchemas;

export const OperationSchemas: OperationSchemaMap = {
  ...AdapterOperationSchemas,
  ...ArtifactOperationSchemas,
  ...ArtifactTransferOperationSchemas,
  ...AutomationOperationSchemas,
  ...CalibrationOperationSchemas,
  ...CampaignOperationSchemas,
  ...ComponentRuntimeOperationSchemas,
  ...DemandOperationSchemas,
  ...ExecutorOperationSchemas,
  ...ExtensionOperationSchemas,
  ...FederationOperationSchemas,
  ...IngestionOperationSchemas,
  ...OrgOperationSchemas,
  ...PlatformOperationSchemas,
  ...ProjectOperationSchemas,
  ...ReliabilityOperationSchemas,
  ...ScriptExecutionOperationSchemas,
  ...SpaceOperationSchemas,
  ...SpecOperationSchemas,
  ...SteeringOperationSchemas,
  ...UpgradeOperationSchemas,
  ...VerificationOperationSchemas,
  ...CoreOperationSchemas,
};
