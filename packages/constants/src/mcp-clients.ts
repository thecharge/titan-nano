import { AdapterOperations } from "./adapters.ts";
import { ArtifactOperations } from "./artifact-roots.ts";
import { ArtifactTransferOperations } from "./artifact-transfers.ts";
import { AuthOperations } from "./auth.ts";
import { Authoring } from "./authoring.ts";
import { AutomationOperations } from "./automations.ts";
import { CalibrationOperations } from "./calibration.ts";
import { CampaignOperations } from "./campaigns.ts";
import { ComponentRuntimeOperations } from "./component-runtime.ts";
import { DemandOperations } from "./demands.ts";
import { ExecutorOperations } from "./executors.ts";
import { ExtensionOperations } from "./extensions.ts";
import { FederationOperations } from "./federation.ts";
import { IngestionOperations } from "./ingestion.ts";
import { OrgOperations } from "./organizations.ts";
import { PeopleOperations } from "./people.ts";
import { PlatformOperations } from "./platform.ts";
import { ProjectOperations } from "./projects.ts";
import { ReliabilityOperations } from "./reliability.ts";
import { ScriptExecutionOperations } from "./scripts.ts";
import { SpaceOperations } from "./spaces.ts";
import { SpecOperations } from "./specs.ts";
import { SteeringOperations } from "./steering.ts";
import { Support } from "./support.ts";
import { UpgradeOperations } from "./upgrades.ts";
import { VerificationOperations } from "./verification.ts";
export const McpClient = {
  codex: "codex",
  claude: "claude",
  antigravity: "antigravity",
  opencode: "opencode",
  t3code: "t3code",
} as const;
export const McpReadOnlyOperations: ReadonlySet<string> = new Set([
  ArtifactOperations.root,
  ArtifactOperations.roots,
  ArtifactOperations.read,
  ArtifactOperations.list,
  ArtifactOperations.revision,
  ProjectOperations.read,
  ProjectOperations.list,
  ProjectOperations.history,
  ProjectOperations.people,
  ProjectOperations.events,
  ProjectOperations.selection,
  ProjectOperations.contexts,
  ProjectOperations.contextHistory,
  AuthOperations.read,
  AuthOperations.history,
  PeopleOperations.me,
  PeopleOperations.read,
  PeopleOperations.list,
  PeopleOperations.history,
  PeopleOperations.events,
  Authoring.render,
  Support.operation,
  "runs.events",
  "runs.read",
  "runs.list",
  "about",
  "capabilities.list",
  "capabilities.describe",
  "catalog.get",
  "catalog.list",
  "catalog.search",
  "skills.list",
  "skills.read",
  "events.read",
  "telemetry.read",
  "settings.read",
  "settings.preview",
  "settings.history",
  CampaignOperations.read,
  CampaignOperations.list,
  SpecOperations.read,
  SpecOperations.list,
  SpecOperations.trace,
  SpecOperations.backlogList,
  SpaceOperations.channelRead,
  SpaceOperations.boardRead,
  SpaceOperations.boardList,
  IngestionOperations.read,
  IngestionOperations.list,
  CalibrationOperations.read,
  CalibrationOperations.list,
  SteeringOperations.inspect,
  SteeringOperations.list,
  AutomationOperations.read,
  AutomationOperations.list,
  AutomationOperations.schedulePreview,
  AutomationOperations.scheduleList,
  AutomationOperations.emulate,
  AutomationOperations.runsList,
  ArtifactTransferOperations.downloadRange,
  ArtifactTransferOperations.s3Check,
  DemandOperations.read,
  DemandOperations.list,
  ExtensionOperations.read,
  ExtensionOperations.list,
  FederationOperations.list,
  UpgradeOperations.read,
  ScriptExecutionOperations.profiles,
  ScriptExecutionOperations.history,
  ComponentRuntimeOperations.discover,
  ComponentRuntimeOperations.jobs,
  ComponentRuntimeOperations.importPreview,
  ExecutorOperations.list,
  ReliabilityOperations.solveFormal,
  ReliabilityOperations.jobsList,
  OrgOperations.read,
  OrgOperations.list,
  AdapterOperations.list,
  PlatformOperations.operationStatus,
  PlatformOperations.starterList,
  PlatformOperations.controlManifest,
  VerificationOperations.dryRun,
  VerificationOperations.exportItem,
  VerificationOperations.skillGuide,
]);
export const McpClientSettings = {
  command: "client-config",
  http: "http",
  remote: "remote",
  jsonIndent: 2,
  fixtureCredential: "titan-local-model-fixture-only",
  enabled: "1",
} as const;
