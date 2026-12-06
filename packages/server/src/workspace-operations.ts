import type { Catalog } from "@titan/catalog";
import {
  AdapterOperations,
  AutomationOperations,
  CalibrationOperations,
  CampaignOperations,
  ComponentRuntimeOperations,
  DemandOperations,
  ExecutorOperations,
  ExtensionOperations,
  FederationOperations,
  IngestionOperations,
  OrgOperations,
  PlatformOperations,
  ReliabilityOperations,
  ScriptExecutionOperations,
  SpaceOperations,
  SpecOperations,
  SteeringOperations,
  UpgradeOperations,
  VerificationOperations,
} from "@titan/constants";
import {
  AdapterMessages,
  AutomationMessages,
  CalibrationMessages,
  CampaignMessages,
  ComponentRuntimeMessages,
  DemandMessages,
  ExecutorMessages,
  ExtensionMessages,
  FederationMessages,
  IngestionMessages,
  OrgMessages,
  PlatformMessages,
  ReliabilityMessages,
  ScriptExecutionMessages,
  SpaceMessages,
  SpecMessages,
  SteeringMessages,
  UpgradeMessages,
  VerificationMessages,
} from "@titan/messages";
import {
  AdapterOperationSchemas,
  AutomationOperationSchemas,
  CalibrationOperationSchemas,
  CampaignOperationSchemas,
  ComponentRuntimeOperationSchemas,
  DemandOperationSchemas,
  ExecutorOperationSchemas,
  ExtensionOperationSchemas,
  FederationOperationSchemas,
  IngestionOperationSchemas,
  type OperationHandler,
  OrgOperationSchemas,
  PlatformOperationSchemas,
  ReliabilityOperationSchemas,
  ScriptExecutionOperationSchemas,
  SpaceOperationSchemas,
  SpecOperationSchemas,
  SteeringOperationSchemas,
  UpgradeOperationSchemas,
  VerificationOperationSchemas,
} from "@titan/types";

import { dispatchAdapterHttp } from "./adapter-dispatcher.ts";
import { dispatchComponent } from "./component-runner.ts";
import { replicateToPeer } from "./federation-transport.ts";
import { runIsolatedFormalSolver } from "./formal-solver.ts";
import { probeScriptProfiles, runBoundScript } from "./script-runner.ts";

export function workspaceOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    ...automationOperations(catalog),
    ...demandOperations(catalog),
    ...extensionAndFederationOperations(catalog),
    ...intelligenceOperations(catalog),
    ...verificationOperations(catalog),
    {
      name: CampaignOperations.create,
      description: CampaignMessages.create,
      ...CampaignOperationSchemas[CampaignOperations.create],
      execute: (identity, input) => catalog.campaigns.create(identity, input),
    },
    {
      name: CampaignOperations.update,
      description: CampaignMessages.update,
      ...CampaignOperationSchemas[CampaignOperations.update],
      execute: (identity, input) => catalog.campaigns.update(identity, input),
    },
    {
      name: CampaignOperations.approve,
      description: CampaignMessages.approve,
      ...CampaignOperationSchemas[CampaignOperations.approve],
      execute: (identity, input) => catalog.campaigns.approve(identity, input),
    },
    {
      name: CampaignOperations.reserve,
      description: CampaignMessages.reserve,
      ...CampaignOperationSchemas[CampaignOperations.reserve],
      execute: (identity, input) => catalog.campaigns.reserve(identity, input),
    },
    {
      name: CampaignOperations.control,
      description: CampaignMessages.control,
      ...CampaignOperationSchemas[CampaignOperations.control],
      execute: (identity, input) => catalog.campaigns.control(identity, input),
    },
    {
      name: CampaignOperations.decide,
      description: CampaignMessages.decide,
      ...CampaignOperationSchemas[CampaignOperations.decide],
      execute: (identity, input) => catalog.campaigns.decide(identity, input),
    },
    {
      name: CampaignOperations.read,
      description: CampaignMessages.read,
      ...CampaignOperationSchemas[CampaignOperations.read],
      execute: (identity, input) => catalog.campaigns.read(identity, input),
    },
    {
      name: CampaignOperations.list,
      description: CampaignMessages.list,
      ...CampaignOperationSchemas[CampaignOperations.list],
      execute: (identity, input) => catalog.campaigns.list(identity, input),
    },
    {
      name: SpecOperations.create,
      description: SpecMessages.create,
      ...SpecOperationSchemas[SpecOperations.create],
      execute: (identity, input) => catalog.specs.create(identity, input),
    },
    {
      name: SpecOperations.update,
      description: SpecMessages.update,
      ...SpecOperationSchemas[SpecOperations.update],
      execute: (identity, input) => catalog.specs.update(identity, input),
    },
    {
      name: SpecOperations.transition,
      description: SpecMessages.transition,
      ...SpecOperationSchemas[SpecOperations.transition],
      execute: (identity, input) => catalog.specs.transition(identity, input),
    },
    {
      name: SpecOperations.read,
      description: SpecMessages.read,
      ...SpecOperationSchemas[SpecOperations.read],
      execute: (identity, input) => catalog.specs.read(identity, input),
    },
    {
      name: SpecOperations.list,
      description: SpecMessages.list,
      ...SpecOperationSchemas[SpecOperations.list],
      execute: (identity, input) => catalog.specs.list(identity, input),
    },
    {
      name: SpecOperations.trace,
      description: SpecMessages.trace,
      ...SpecOperationSchemas[SpecOperations.trace],
      execute: (identity, input) => catalog.specs.trace(identity, input),
    },
    {
      name: SpecOperations.backlogCreate,
      description: SpecMessages.backlogCreate,
      ...SpecOperationSchemas[SpecOperations.backlogCreate],
      execute: (identity, input) => catalog.specs.createBacklog(identity, input),
    },
    {
      name: SpecOperations.backlogPrioritize,
      description: SpecMessages.backlogPrioritize,
      ...SpecOperationSchemas[SpecOperations.backlogPrioritize],
      execute: (identity, input) => catalog.specs.prioritizeBacklog(identity, input),
    },
    {
      name: SpecOperations.backlogDispatch,
      description: SpecMessages.backlogDispatch,
      ...SpecOperationSchemas[SpecOperations.backlogDispatch],
      execute: (identity, input) => catalog.specs.dispatchBacklog(identity, input),
    },
    {
      name: SpecOperations.backlogList,
      description: SpecMessages.backlogList,
      ...SpecOperationSchemas[SpecOperations.backlogList],
      execute: (identity, input) => catalog.specs.listBacklog(identity, input),
    },
    {
      name: SpecOperations.releasePrepare,
      description: SpecMessages.releasePrepare,
      ...SpecOperationSchemas[SpecOperations.releasePrepare],
      execute: (identity, input) => catalog.specs.prepareRelease(identity, input),
    },
    {
      name: SpecOperations.incidentRecord,
      description: SpecMessages.incidentRecord,
      ...SpecOperationSchemas[SpecOperations.incidentRecord],
      execute: (identity, input) => catalog.specs.recordIncident(identity, input),
    },
    {
      name: SpaceOperations.channelCreate,
      description: SpaceMessages.channelCreate,
      ...SpaceOperationSchemas[SpaceOperations.channelCreate],
      execute: (identity, input) => catalog.spaces.createChannel(identity, input),
    },
    {
      name: SpaceOperations.channelPost,
      description: SpaceMessages.channelPost,
      ...SpaceOperationSchemas[SpaceOperations.channelPost],
      execute: (identity, input) => catalog.spaces.postChannel(identity, input),
    },
    {
      name: SpaceOperations.channelRead,
      description: SpaceMessages.channelRead,
      ...SpaceOperationSchemas[SpaceOperations.channelRead],
      execute: (identity, input) => catalog.spaces.readChannel(identity, input),
    },
    {
      name: SpaceOperations.channelAck,
      description: SpaceMessages.channelAck,
      ...SpaceOperationSchemas[SpaceOperations.channelAck],
      execute: (identity, input) => catalog.spaces.ackChannel(identity, input),
    },
    {
      name: SpaceOperations.boardCreate,
      description: SpaceMessages.boardCreate,
      ...SpaceOperationSchemas[SpaceOperations.boardCreate],
      execute: (identity, input) => catalog.spaces.createBoard(identity, input),
    },
    {
      name: SpaceOperations.boardUpdate,
      description: SpaceMessages.boardUpdate,
      ...SpaceOperationSchemas[SpaceOperations.boardUpdate],
      execute: (identity, input) => catalog.spaces.updateBoard(identity, input),
    },
    {
      name: SpaceOperations.boardRead,
      description: SpaceMessages.boardRead,
      ...SpaceOperationSchemas[SpaceOperations.boardRead],
      execute: (identity, input) => catalog.spaces.readBoard(identity, input),
    },
    {
      name: SpaceOperations.boardList,
      description: SpaceMessages.boardList,
      ...SpaceOperationSchemas[SpaceOperations.boardList],
      execute: (identity, input) => catalog.spaces.listBoards(identity, input),
    },
  ];
}

function intelligenceOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: IngestionOperations.submit,
      description: IngestionMessages.submit,
      ...IngestionOperationSchemas[IngestionOperations.submit],
      execute: (identity, input) => catalog.ingestion.submit(identity, input),
    },
    {
      name: IngestionOperations.evaluate,
      description: IngestionMessages.evaluate,
      ...IngestionOperationSchemas[IngestionOperations.evaluate],
      execute: (identity, input) => catalog.ingestion.evaluate(identity, input),
    },
    {
      name: IngestionOperations.corroborate,
      description: IngestionMessages.corroborate,
      ...IngestionOperationSchemas[IngestionOperations.corroborate],
      execute: (identity, input) => catalog.ingestion.corroborate(identity, input),
    },
    {
      name: IngestionOperations.publish,
      description: IngestionMessages.publish,
      ...IngestionOperationSchemas[IngestionOperations.publish],
      execute: (identity, input) => catalog.ingestion.publish(identity, input),
    },
    {
      name: IngestionOperations.retract,
      description: IngestionMessages.retract,
      ...IngestionOperationSchemas[IngestionOperations.retract],
      execute: (identity, input) => catalog.ingestion.retract(identity, input),
    },
    {
      name: IngestionOperations.read,
      description: IngestionMessages.read,
      ...IngestionOperationSchemas[IngestionOperations.read],
      execute: (identity, input) => catalog.ingestion.read(identity, input),
    },
    {
      name: IngestionOperations.list,
      description: IngestionMessages.list,
      ...IngestionOperationSchemas[IngestionOperations.list],
      execute: (identity, input) => catalog.ingestion.list(identity, input),
    },
    {
      name: CalibrationOperations.datasetSave,
      description: CalibrationMessages.datasetSave,
      ...CalibrationOperationSchemas[CalibrationOperations.datasetSave],
      execute: (identity, input) => catalog.calibration.saveDataset(identity, input),
    },
    {
      name: CalibrationOperations.evaluate,
      description: CalibrationMessages.evaluate,
      ...CalibrationOperationSchemas[CalibrationOperations.evaluate],
      execute: (identity, input) => catalog.calibration.evaluate(identity, input),
    },
    {
      name: CalibrationOperations.policyUpdate,
      description: CalibrationMessages.policyUpdate,
      ...CalibrationOperationSchemas[CalibrationOperations.policyUpdate],
      execute: (identity, input) => catalog.calibration.updatePolicy(identity, input),
    },
    {
      name: CalibrationOperations.read,
      description: CalibrationMessages.read,
      ...CalibrationOperationSchemas[CalibrationOperations.read],
      execute: (identity, input) => catalog.calibration.read(identity, input),
    },
    {
      name: CalibrationOperations.list,
      description: CalibrationMessages.list,
      ...CalibrationOperationSchemas[CalibrationOperations.list],
      execute: (identity, input) => catalog.calibration.list(identity, input),
    },
    {
      name: SteeringOperations.open,
      description: SteeringMessages.open,
      ...SteeringOperationSchemas[SteeringOperations.open],
      execute: (identity, input) => catalog.steering.open(identity, input),
    },
    {
      name: SteeringOperations.direct,
      description: SteeringMessages.direct,
      ...SteeringOperationSchemas[SteeringOperations.direct],
      execute: (identity, input) => catalog.steering.direct(identity, input),
    },
    {
      name: SteeringOperations.ack,
      description: SteeringMessages.ack,
      ...SteeringOperationSchemas[SteeringOperations.ack],
      execute: (identity, input) => catalog.steering.ack(identity, input),
    },
    {
      name: SteeringOperations.inspect,
      description: SteeringMessages.inspect,
      ...SteeringOperationSchemas[SteeringOperations.inspect],
      execute: (identity, input) => catalog.steering.inspect(identity, input),
    },
    {
      name: SteeringOperations.list,
      description: SteeringMessages.list,
      ...SteeringOperationSchemas[SteeringOperations.list],
      execute: (identity, input) => catalog.steering.list(identity, input),
    },
  ];
}

function automationOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: AutomationOperations.create,
      description: AutomationMessages.create,
      ...AutomationOperationSchemas[AutomationOperations.create],
      execute: (identity, input) => catalog.automations.create(identity, input),
    },
    {
      name: AutomationOperations.update,
      description: AutomationMessages.update,
      ...AutomationOperationSchemas[AutomationOperations.update],
      execute: (identity, input) => catalog.automations.update(identity, input),
    },
    {
      name: AutomationOperations.copy,
      description: AutomationMessages.copy,
      ...AutomationOperationSchemas[AutomationOperations.copy],
      execute: (identity, input) => catalog.automations.copy(identity, input),
    },
    {
      name: AutomationOperations.activate,
      description: AutomationMessages.activate,
      ...AutomationOperationSchemas[AutomationOperations.activate],
      execute: (identity, input) => catalog.automations.activate(identity, input),
    },
    {
      name: AutomationOperations.read,
      description: AutomationMessages.read,
      ...AutomationOperationSchemas[AutomationOperations.read],
      execute: (identity, input) => catalog.automations.read(identity, input),
    },
    {
      name: AutomationOperations.list,
      description: AutomationMessages.list,
      ...AutomationOperationSchemas[AutomationOperations.list],
      execute: (identity, input) => catalog.automations.list(identity, input),
    },
    {
      name: AutomationOperations.scheduleCreate,
      description: AutomationMessages.scheduleCreate,
      ...AutomationOperationSchemas[AutomationOperations.scheduleCreate],
      execute: (identity, input) => catalog.automations.createSchedule(identity, input),
    },
    {
      name: AutomationOperations.scheduleUpdate,
      description: AutomationMessages.scheduleUpdate,
      ...AutomationOperationSchemas[AutomationOperations.scheduleUpdate],
      execute: (identity, input) => catalog.automations.updateSchedule(identity, input),
    },
    {
      name: AutomationOperations.schedulePreview,
      description: AutomationMessages.schedulePreview,
      ...AutomationOperationSchemas[AutomationOperations.schedulePreview],
      execute: (identity, input) => catalog.automations.preview(identity, input),
    },
    {
      name: AutomationOperations.scheduleControl,
      description: AutomationMessages.scheduleControl,
      ...AutomationOperationSchemas[AutomationOperations.scheduleControl],
      execute: (identity, input) => catalog.automations.controlSchedule(identity, input),
    },
    {
      name: AutomationOperations.scheduleList,
      description: AutomationMessages.scheduleList,
      ...AutomationOperationSchemas[AutomationOperations.scheduleList],
      execute: (identity, input) => catalog.automations.listSchedules(identity, input),
    },
    {
      name: AutomationOperations.signal,
      description: AutomationMessages.signal,
      ...AutomationOperationSchemas[AutomationOperations.signal],
      execute: (identity, input) => catalog.automations.signal(identity, input),
    },
    {
      name: AutomationOperations.admitDue,
      description: AutomationMessages.admitDue,
      ...AutomationOperationSchemas[AutomationOperations.admitDue],
      execute: (identity, input) => catalog.automations.admitDue(identity, input),
    },
    {
      name: AutomationOperations.emulate,
      description: AutomationMessages.emulate,
      ...AutomationOperationSchemas[AutomationOperations.emulate],
      execute: (identity, input) => catalog.automations.emulate(identity, input),
    },
    {
      name: AutomationOperations.runAction,
      description: AutomationMessages.runAction,
      ...AutomationOperationSchemas[AutomationOperations.runAction],
      execute: (identity, input) => catalog.automations.runAction(identity, input),
    },
    {
      name: AutomationOperations.runsList,
      description: AutomationMessages.runsList,
      ...AutomationOperationSchemas[AutomationOperations.runsList],
      execute: (identity, input) => catalog.automations.listRuns(identity, input),
    },
  ];
}

function demandOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: DemandOperations.create,
      description: DemandMessages.create,
      ...DemandOperationSchemas[DemandOperations.create],
      execute: (identity, input) => catalog.demands.create(identity, input),
    },
    {
      name: DemandOperations.dispatch,
      description: DemandMessages.dispatch,
      ...DemandOperationSchemas[DemandOperations.dispatch],
      execute: (identity, input) => catalog.demands.dispatch(identity, input),
    },
    {
      name: DemandOperations.packet,
      description: DemandMessages.packet,
      ...DemandOperationSchemas[DemandOperations.packet],
      execute: (identity, input) => catalog.demands.packet(identity, input),
    },
    {
      name: DemandOperations.release,
      description: DemandMessages.release,
      ...DemandOperationSchemas[DemandOperations.release],
      execute: (identity, input) => catalog.demands.release(identity, input),
    },
    {
      name: DemandOperations.read,
      description: DemandMessages.read,
      ...DemandOperationSchemas[DemandOperations.read],
      execute: (identity, input) => catalog.demands.read(identity, input),
    },
    {
      name: DemandOperations.list,
      description: DemandMessages.list,
      ...DemandOperationSchemas[DemandOperations.list],
      execute: (identity, input) => catalog.demands.list(identity, input),
    },
  ];
}

function extensionAndFederationOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: ExtensionOperations.install,
      description: ExtensionMessages.install,
      ...ExtensionOperationSchemas[ExtensionOperations.install],
      execute: (identity, input) => catalog.extensions.install(identity, input),
    },
    {
      name: ExtensionOperations.update,
      description: ExtensionMessages.update,
      ...ExtensionOperationSchemas[ExtensionOperations.update],
      execute: (identity, input) => catalog.extensions.update(identity, input),
    },
    {
      name: ExtensionOperations.remove,
      description: ExtensionMessages.remove,
      ...ExtensionOperationSchemas[ExtensionOperations.remove],
      execute: (identity, input) => catalog.extensions.remove(identity, input),
    },
    {
      name: ExtensionOperations.ingress,
      description: ExtensionMessages.ingress,
      ...ExtensionOperationSchemas[ExtensionOperations.ingress],
      execute: (identity, input) => catalog.extensions.ingress(identity, input),
    },
    {
      name: ExtensionOperations.read,
      description: ExtensionMessages.read,
      ...ExtensionOperationSchemas[ExtensionOperations.read],
      execute: (identity, input) => catalog.extensions.read(identity, input),
    },
    {
      name: ExtensionOperations.list,
      description: ExtensionMessages.list,
      ...ExtensionOperationSchemas[ExtensionOperations.list],
      execute: (identity, input) => catalog.extensions.list(identity, input),
    },
    {
      name: FederationOperations.join,
      description: FederationMessages.join,
      ...FederationOperationSchemas[FederationOperations.join],
      execute: (identity, input) => catalog.federation.join(identity, input),
    },
    {
      name: FederationOperations.succeed,
      description: FederationMessages.succeed,
      ...FederationOperationSchemas[FederationOperations.succeed],
      execute: (identity, input) => catalog.federation.succeed(identity, input),
    },
    {
      name: FederationOperations.linkState,
      description: FederationMessages.linkState,
      ...FederationOperationSchemas[FederationOperations.linkState],
      execute: (identity, input) => catalog.federation.setLinkState(identity, input),
    },
    {
      name: FederationOperations.sync,
      description: FederationMessages.sync,
      ...FederationOperationSchemas[FederationOperations.sync],
      execute: (identity, input) => catalog.federation.sync(identity, input),
    },
    {
      name: FederationOperations.retract,
      description: FederationMessages.retract,
      ...FederationOperationSchemas[FederationOperations.retract],
      execute: (identity, input) => catalog.federation.retract(identity, input),
    },
    {
      name: FederationOperations.list,
      description: FederationMessages.list,
      ...FederationOperationSchemas[FederationOperations.list],
      execute: (identity, input) => catalog.federation.list(identity, input),
    },
    {
      name: FederationOperations.replicate,
      description: FederationMessages.replicate,
      ...FederationOperationSchemas[FederationOperations.replicate],
      execute: (identity, input) => replicateToPeer(catalog, identity, input),
    },
    {
      name: UpgradeOperations.check,
      description: UpgradeMessages.check,
      ...UpgradeOperationSchemas[UpgradeOperations.check],
      execute: (identity, input) => catalog.upgrades.check(identity, input),
    },
    {
      name: UpgradeOperations.policy,
      description: UpgradeMessages.policy,
      ...UpgradeOperationSchemas[UpgradeOperations.policy],
      execute: (identity, input) => catalog.upgrades.setPolicy(identity, input),
    },
    {
      name: UpgradeOperations.run,
      description: UpgradeMessages.run,
      ...UpgradeOperationSchemas[UpgradeOperations.run],
      execute: (identity, input) => catalog.upgrades.run(identity, input),
    },
    {
      name: UpgradeOperations.read,
      description: UpgradeMessages.read,
      ...UpgradeOperationSchemas[UpgradeOperations.read],
      execute: (identity, input) => catalog.upgrades.read(identity, input),
    },
    {
      name: ScriptExecutionOperations.profiles,
      description: ScriptExecutionMessages.profiles,
      ...ScriptExecutionOperationSchemas[ScriptExecutionOperations.profiles],
      execute: async (identity) => {
        await catalog.checkAccess(identity);
        return probeScriptProfiles();
      },
    },
    {
      name: ScriptExecutionOperations.execute,
      description: ScriptExecutionMessages.execute,
      ...ScriptExecutionOperationSchemas[ScriptExecutionOperations.execute],
      execute: (identity, input) =>
        catalog.scripts.execute(
          identity,
          input,
          (caller, id, revision) => catalog.get(caller, { id, revision }),
          runBoundScript,
        ),
    },
    {
      name: ScriptExecutionOperations.history,
      description: ScriptExecutionMessages.history,
      ...ScriptExecutionOperationSchemas[ScriptExecutionOperations.history],
      execute: (identity, input) => catalog.scripts.history(identity, input),
    },
    ...componentRuntimeOperations(catalog),
    ...executorOperations(catalog),
    ...reliabilityOperations(catalog),
    ...orgAndAdapterOperations(catalog),
    ...platformOperations(catalog),
  ];
}

function componentRuntimeOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: ComponentRuntimeOperations.discover,
      description: ComponentRuntimeMessages.discover,
      ...ComponentRuntimeOperationSchemas[ComponentRuntimeOperations.discover],
      execute: (identity, input) =>
        catalog.componentRuntime.discover(identity, input, (caller, id, revision) =>
          catalog.get(caller, { id, revision }),
        ),
    },
    {
      name: ComponentRuntimeOperations.invoke,
      description: ComponentRuntimeMessages.invoke,
      ...ComponentRuntimeOperationSchemas[ComponentRuntimeOperations.invoke],
      execute: (identity, input) =>
        catalog.componentRuntime.invoke(
          identity,
          input,
          (caller, id, revision) => catalog.get(caller, { id, revision }),
          dispatchComponent,
        ),
    },
    {
      name: ComponentRuntimeOperations.recover,
      description: ComponentRuntimeMessages.recover,
      ...ComponentRuntimeOperationSchemas[ComponentRuntimeOperations.recover],
      execute: (identity, input) => catalog.componentRuntime.recover(identity, input),
    },
    {
      name: ComponentRuntimeOperations.jobs,
      description: ComponentRuntimeMessages.jobs,
      ...ComponentRuntimeOperationSchemas[ComponentRuntimeOperations.jobs],
      execute: (identity, input) => catalog.componentRuntime.jobs(identity, input),
    },
    {
      name: ComponentRuntimeOperations.importPreview,
      description: ComponentRuntimeMessages.importPreview,
      ...ComponentRuntimeOperationSchemas[ComponentRuntimeOperations.importPreview],
      execute: (identity, input) => catalog.componentRuntime.importPreview(identity, input),
    },
    {
      name: ComponentRuntimeOperations.importApply,
      description: ComponentRuntimeMessages.importApply,
      ...ComponentRuntimeOperationSchemas[ComponentRuntimeOperations.importApply],
      execute: (identity, input) =>
        catalog.componentRuntime.importApply(identity, input, (caller, requestKey, content) =>
          catalog.create(caller, { requestKey, content }),
        ),
    },
  ];
}

function executorOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: ExecutorOperations.register,
      description: ExecutorMessages.register,
      ...ExecutorOperationSchemas[ExecutorOperations.register],
      execute: (identity, input) => catalog.executors.register(identity, input),
    },
    {
      name: ExecutorOperations.enqueue,
      description: ExecutorMessages.enqueue,
      ...ExecutorOperationSchemas[ExecutorOperations.enqueue],
      execute: (identity, input) => catalog.executors.enqueue(identity, input),
    },
    {
      name: ExecutorOperations.claim,
      description: ExecutorMessages.claim,
      ...ExecutorOperationSchemas[ExecutorOperations.claim],
      execute: (identity, input) => catalog.executors.claim(identity, input),
    },
    {
      name: ExecutorOperations.checkpoint,
      description: ExecutorMessages.checkpoint,
      ...ExecutorOperationSchemas[ExecutorOperations.checkpoint],
      execute: (identity, input) => catalog.executors.checkpoint(identity, input),
    },
    {
      name: ExecutorOperations.complete,
      description: ExecutorMessages.complete,
      ...ExecutorOperationSchemas[ExecutorOperations.complete],
      execute: (identity, input) => catalog.executors.complete(identity, input),
    },
    {
      name: ExecutorOperations.reconcile,
      description: ExecutorMessages.reconcile,
      ...ExecutorOperationSchemas[ExecutorOperations.reconcile],
      execute: (identity, input) => catalog.executors.reconcile(identity, input),
    },
    {
      name: ExecutorOperations.list,
      description: ExecutorMessages.list,
      ...ExecutorOperationSchemas[ExecutorOperations.list],
      execute: (identity, input) => catalog.executors.list(identity, input),
    },
  ];
}

function reliabilityOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: ReliabilityOperations.solveFormal,
      description: ReliabilityMessages.solveFormal,
      ...ReliabilityOperationSchemas[ReliabilityOperations.solveFormal],
      execute: async (identity, input) => {
        await catalog.checkAccess(identity);
        return runIsolatedFormalSolver(input);
      },
    },
    {
      name: ReliabilityOperations.registerContent,
      description: ReliabilityMessages.registerContent,
      ...ReliabilityOperationSchemas[ReliabilityOperations.registerContent],
      execute: (identity, input) => catalog.reliability.registerContent(identity, input),
    },
    {
      name: ReliabilityOperations.mergePlan,
      description: ReliabilityMessages.mergePlan,
      ...ReliabilityOperationSchemas[ReliabilityOperations.mergePlan],
      execute: (identity, input) => catalog.reliability.mergePlan(identity, input),
    },
    {
      name: ReliabilityOperations.mergeApply,
      description: ReliabilityMessages.mergeApply,
      ...ReliabilityOperationSchemas[ReliabilityOperations.mergeApply],
      execute: (identity, input) => catalog.reliability.mergeApply(identity, input),
    },
    {
      name: ReliabilityOperations.mergeUndo,
      description: ReliabilityMessages.mergeUndo,
      ...ReliabilityOperationSchemas[ReliabilityOperations.mergeUndo],
      execute: (identity, input) => catalog.reliability.mergeUndo(identity, input),
    },
    {
      name: ReliabilityOperations.jobRecord,
      description: ReliabilityMessages.jobRecord,
      ...ReliabilityOperationSchemas[ReliabilityOperations.jobRecord],
      execute: (identity, input) => catalog.reliability.jobRecord(identity, input),
    },
    {
      name: ReliabilityOperations.jobReplay,
      description: ReliabilityMessages.jobReplay,
      ...ReliabilityOperationSchemas[ReliabilityOperations.jobReplay],
      execute: (identity, input) => catalog.reliability.jobReplay(identity, input),
    },
    {
      name: ReliabilityOperations.jobsList,
      description: ReliabilityMessages.jobsList,
      ...ReliabilityOperationSchemas[ReliabilityOperations.jobsList],
      execute: (identity, input) => catalog.reliability.jobsList(identity, input),
    },
    {
      name: ReliabilityOperations.causeCheck,
      description: ReliabilityMessages.causeCheck,
      ...ReliabilityOperationSchemas[ReliabilityOperations.causeCheck],
      execute: (identity, input) => catalog.reliability.causeCheck(identity, input),
    },
  ];
}

function orgAndAdapterOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: OrgOperations.catalogSave,
      description: OrgMessages.catalogSave,
      ...OrgOperationSchemas[OrgOperations.catalogSave],
      execute: (identity, input) => catalog.organizations.catalogSave(identity, input),
    },
    {
      name: OrgOperations.onboard,
      description: OrgMessages.onboard,
      ...OrgOperationSchemas[OrgOperations.onboard],
      execute: (identity, input) => catalog.organizations.onboard(identity, input),
    },
    {
      name: OrgOperations.memberAction,
      description: OrgMessages.memberAction,
      ...OrgOperationSchemas[OrgOperations.memberAction],
      execute: (identity, input) => catalog.organizations.memberAction(identity, input),
    },
    {
      name: OrgOperations.billingApply,
      description: OrgMessages.billingApply,
      ...OrgOperationSchemas[OrgOperations.billingApply],
      execute: (identity, input) => catalog.organizations.billingApply(identity, input),
    },
    {
      name: OrgOperations.lifecycle,
      description: OrgMessages.lifecycle,
      ...OrgOperationSchemas[OrgOperations.lifecycle],
      execute: (identity, input) => catalog.organizations.lifecycle(identity, input),
    },
    {
      name: OrgOperations.read,
      description: OrgMessages.read,
      ...OrgOperationSchemas[OrgOperations.read],
      execute: (identity, input) => catalog.organizations.read(identity, input),
    },
    {
      name: OrgOperations.list,
      description: OrgMessages.list,
      ...OrgOperationSchemas[OrgOperations.list],
      execute: (identity, input) => catalog.organizations.list(identity, input),
    },
    {
      name: AdapterOperations.register,
      description: AdapterMessages.register,
      ...AdapterOperationSchemas[AdapterOperations.register],
      execute: (identity, input) => catalog.adapters.register(identity, input),
    },
    {
      name: AdapterOperations.rotateToken,
      description: AdapterMessages.rotateToken,
      ...AdapterOperationSchemas[AdapterOperations.rotateToken],
      execute: (identity, input) => catalog.adapters.rotateToken(identity, input),
    },
    {
      name: AdapterOperations.webhookIngest,
      description: AdapterMessages.webhookIngest,
      ...AdapterOperationSchemas[AdapterOperations.webhookIngest],
      execute: (identity, input) => catalog.adapters.webhookIngest(identity, input),
    },
    {
      name: AdapterOperations.dispatch,
      description: AdapterMessages.dispatch,
      ...AdapterOperationSchemas[AdapterOperations.dispatch],
      execute: (identity, input) => catalog.adapters.dispatch(identity, input, dispatchAdapterHttp),
    },
    {
      name: AdapterOperations.list,
      description: AdapterMessages.list,
      ...AdapterOperationSchemas[AdapterOperations.list],
      execute: (identity, input) => catalog.adapters.list(identity, input),
    },
  ];
}

function platformOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: PlatformOperations.operationStart,
      description: PlatformMessages.operationStart,
      ...PlatformOperationSchemas[PlatformOperations.operationStart],
      execute: (identity, input) => catalog.platform.operationStart(identity, input),
    },
    {
      name: PlatformOperations.operationUpdate,
      description: PlatformMessages.operationUpdate,
      ...PlatformOperationSchemas[PlatformOperations.operationUpdate],
      execute: (identity, input) => catalog.platform.operationUpdate(identity, input),
    },
    {
      name: PlatformOperations.operationStatus,
      description: PlatformMessages.operationStatus,
      ...PlatformOperationSchemas[PlatformOperations.operationStatus],
      execute: (identity, input) => catalog.platform.operationStatus(identity, input),
    },
    {
      name: PlatformOperations.starterSync,
      description: PlatformMessages.starterSync,
      ...PlatformOperationSchemas[PlatformOperations.starterSync],
      execute: (identity, input) => catalog.platform.starterSync(identity, input),
    },
    {
      name: PlatformOperations.starterEdit,
      description: PlatformMessages.starterEdit,
      ...PlatformOperationSchemas[PlatformOperations.starterEdit],
      execute: (identity, input) => catalog.platform.starterEdit(identity, input),
    },
    {
      name: PlatformOperations.starterRemove,
      description: PlatformMessages.starterRemove,
      ...PlatformOperationSchemas[PlatformOperations.starterRemove],
      execute: (identity, input) => catalog.platform.starterRemove(identity, input),
    },
    {
      name: PlatformOperations.starterReset,
      description: PlatformMessages.starterReset,
      ...PlatformOperationSchemas[PlatformOperations.starterReset],
      execute: (identity, input) => catalog.platform.starterReset(identity, input),
    },
    {
      name: PlatformOperations.starterList,
      description: PlatformMessages.starterList,
      ...PlatformOperationSchemas[PlatformOperations.starterList],
      execute: (identity, input) => catalog.platform.starterList(identity, input),
    },
  ];
}

function verificationOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: VerificationOperations.dryRun,
      description: VerificationMessages.dryRun,
      ...VerificationOperationSchemas[VerificationOperations.dryRun],
      execute: (identity, input) => catalog.verification.dryRun(identity, input),
    },
    {
      name: VerificationOperations.verify,
      description: VerificationMessages.verify,
      ...VerificationOperationSchemas[VerificationOperations.verify],
      execute: (identity, input) => catalog.verification.verify(identity, input),
    },
    {
      name: VerificationOperations.publish,
      description: VerificationMessages.publish,
      ...VerificationOperationSchemas[VerificationOperations.publish],
      execute: (identity, input) => catalog.verification.publish(identity, input),
    },
    {
      name: VerificationOperations.exportItem,
      description: VerificationMessages.exportItem,
      ...VerificationOperationSchemas[VerificationOperations.exportItem],
      execute: (identity, input) => catalog.verification.exportItem(identity, input),
    },
  ];
}
