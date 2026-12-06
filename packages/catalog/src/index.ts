import {
  BuiltinCatalog,
  CatalogAction,
  CatalogKind,
  CatalogSql,
  CatalogState,
  DashboardSettings,
  ErrorCode,
  EventSettings,
  EventSql,
  ItemAccessSql,
  PeopleSql,
  ProjectSettings,
  Text,
} from "@titan/constants";
import { CatalogMessages, TitanWorkSkill, TitanWorkSkillTitle } from "@titan/messages";
import {
  type CatalogContent,
  type CatalogCreate,
  type CatalogDelete,
  type CatalogRecord,
  CatalogRowsSchema,
  type CatalogUpdate,
  CreateCatalogSchema,
  CurrentRowsSchema,
  type Database,
  DeleteCatalogSchema,
  DependencyRowsSchema,
  DuplicateRowsSchema,
  type EventPage,
  EventRowsSchema,
  type Identity,
  ItemWriteRowsSchema,
  ListCatalogSchema,
  ReadCatalogSchema,
  ReadEventsSchema,
  ReadTelemetrySchema,
  RequestIdentitySchema,
  RequestRowsSchema,
  TelemetryRowsSchema,
  TemplateRenderSchema,
  type Transaction,
  UpdateCatalogSchema,
} from "@titan/types";
import { authorize, currentMember, read } from "./access.ts";
import { AdapterStore } from "./adapters.ts";
import { RequestAdmission } from "./admission.ts";
import { ArtifactTransferStore } from "./artifact-transfers.ts";
import { ArtifactIndex } from "./artifacts.ts";
import { AccessStore, initializeAccess } from "./auth.ts";
import { AutomationStore } from "./automations.ts";
import { CalibrationStore } from "./calibration.ts";
import { CampaignStore } from "./campaigns.ts";
import { ComponentRuntimeStore } from "./component-runtime.ts";
import { queryBeforeDeadline } from "./deadline.ts";
import { DemandStore } from "./demands.ts";
import { ExecutorStore } from "./executors.ts";
import { ExtensionStore } from "./extensions.ts";
import { FederationStore } from "./federation.ts";
import { IngestionStore } from "./ingestion.ts";
import { initializeCatalog } from "./migrations.ts";
import { OrganizationStore } from "./organizations.ts";
import { PeopleStore } from "./people.ts";
import { PlatformStore } from "./platform.ts";
import {
  checkItemProjectWrite,
  checkNewItemProject,
  checkSharedProjects,
} from "./project-access.ts";
import { ProjectContexts } from "./project-contexts.ts";
import { ProjectStore } from "./projects.ts";
import { ReliabilityStore } from "./reliability.ts";
import { WorkflowRuns } from "./runs.ts";
import { ScriptExecutionStore } from "./scripts.ts";
import { SettingsStore } from "./settings.ts";
import { SpaceStore } from "./spaces.ts";
import { SpecStore } from "./specs.ts";
import { SteeringStore } from "./steering.ts";
import { renderTemplate } from "./templates.ts";
import { UpgradeStore } from "./upgrades.ts";
import {
  CatalogError,
  checkItemSharing,
  checkKnowledgeOwner,
  dependencies,
  digest,
  failDependencies,
} from "./validation.ts";
import { VerificationStore } from "./verification.ts";

export { admitChallenger, admitStepAcceptance } from "./arbitration.ts";
export { scoreCalibrationReport } from "./calibration.ts";
export { queryBeforeDeadline } from "./deadline.ts";
export {
  checkEvaluatorBatch,
  checkFormalFormula,
  checkSourceCoverage,
  computeCorroboration,
  evaluateCandidate,
} from "./ingestion-checks.ts";
export { acceptLease } from "./lease.ts";
export { previewSchedule, validateScheduleSpec } from "./schedule-clock.ts";
export { CatalogError, checkWorkflow } from "./validation.ts";

export class Catalog {
  readonly access: AccessStore;
  readonly artifacts: ArtifactIndex;
  readonly people: PeopleStore;
  readonly settings: SettingsStore;
  readonly runs: WorkflowRuns;
  readonly admission: RequestAdmission;
  readonly projects: ProjectStore;
  readonly projectContexts: ProjectContexts;
  readonly campaigns: CampaignStore;
  readonly specs: SpecStore;
  readonly spaces: SpaceStore;
  readonly ingestion: IngestionStore;
  readonly calibration: CalibrationStore;
  readonly steering: SteeringStore;
  readonly automations: AutomationStore;
  readonly artifactTransfers: ArtifactTransferStore;
  readonly demands: DemandStore;
  readonly extensions: ExtensionStore;
  readonly federation: FederationStore;
  readonly upgrades: UpgradeStore;
  readonly scripts: ScriptExecutionStore;
  readonly componentRuntime: ComponentRuntimeStore;
  readonly executors: ExecutorStore;
  readonly reliability: ReliabilityStore;
  readonly organizations: OrganizationStore;
  readonly adapters: AdapterStore;
  readonly platform: PlatformStore;
  readonly verification: VerificationStore;
  constructor(private readonly database: Database) {
    this.access = new AccessStore(database);
    this.artifacts = new ArtifactIndex(database);
    this.people = new PeopleStore(database);
    this.settings = new SettingsStore(database);
    this.admission = new RequestAdmission(database, this.settings);
    this.runs = new WorkflowRuns(database);
    this.projects = new ProjectStore(database);
    this.projectContexts = new ProjectContexts(database);
    this.campaigns = new CampaignStore(database);
    this.specs = new SpecStore(database);
    this.spaces = new SpaceStore(database);
    this.ingestion = new IngestionStore(database);
    this.calibration = new CalibrationStore(database);
    this.steering = new SteeringStore(database);
    this.automations = new AutomationStore(database);
    this.artifactTransfers = new ArtifactTransferStore(database);
    this.demands = new DemandStore(database);
    this.extensions = new ExtensionStore(database);
    this.federation = new FederationStore(database);
    this.upgrades = new UpgradeStore(database);
    this.scripts = new ScriptExecutionStore(database);
    this.componentRuntime = new ComponentRuntimeStore(database);
    this.executors = new ExecutorStore(database);
    this.reliability = new ReliabilityStore(database);
    this.organizations = new OrganizationStore(database);
    this.adapters = new AdapterStore(database);
    this.platform = new PlatformStore(database);
    this.verification = new VerificationStore(database);
  }

  async checkAccess(caller: Identity) {
    const identity = RequestIdentitySchema.parse(caller);
    return currentMember(this.database, identity);
  }

  async render(caller: Identity, input: unknown) {
    const request = TemplateRenderSchema.parse(input);
    const record = await this.get(caller, { id: request.id, revision: request.revision });
    return renderTemplate(record, request);
  }

  async initialize(): Promise<void> {
    await initializeCatalog(this.database);
  }

  async initializeOwner(caller: Identity, name: string): Promise<void> {
    const identity = RequestIdentitySchema.parse(caller);
    await this.database.begin(async (transaction) => {
      await queryBeforeDeadline(transaction.unsafe(PeopleSql.lock, [identity.workspaceId]));
      const created = await transaction.unsafe(CatalogSql.workspaceCreate, [
        identity.workspaceId,
        name,
      ]);
      if (created.length > 0) {
        await transaction.unsafe(CatalogSql.ownerCreate, [
          identity.workspaceId,
          identity.identityId,
        ]);
        await seedWorkSkill(transaction, identity);
      }
      await initializeAccess(transaction, identity);
    });
  }

  async create(caller: Identity, input: unknown): Promise<CatalogRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = CreateCatalogSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(transaction, identity, request.requestKey, digest(request));
      if (previous !== null) return previous;
      checkKnowledgeOwner(request.content, identity);
      await checkNewItemProject(transaction, identity, request.content);
      await checkDependencies(transaction, identity, request.content);
      if (request.deduplicate) {
        const existing = await findDuplicate(transaction, identity, request.content);
        if (existing !== null) {
          await saveRequest(transaction, identity, request, existing);
          return existing;
        }
      }
      const record = makeRecord(identity, crypto.randomUUID(), 1, request.content, false);
      await transaction.unsafe(CatalogSql.create, [
        identity.workspaceId,
        record.id,
        record.content.kind,
      ]);
      return save(transaction, identity, request, record, CatalogAction.create);
    });
  }

  async update(caller: Identity, input: unknown): Promise<CatalogRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = UpdateCatalogSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(transaction, identity, request.requestKey, digest(request));
      if (previous !== null) return previous;
      const current = await lockCurrent(
        transaction,
        identity,
        request.id,
        request.expectedRevision,
      );
      if (current.kind !== request.content.kind) failConflict();
      checkKnowledgeOwner(request.content, identity, current.ownerId);
      checkItemSharing(request.content, current.content, identity, current.ownerId);
      await checkSharedProjects(transaction, identity, request.content, current.content);
      await checkItemProjectWrite(transaction, identity, request.content);
      await checkReadable(transaction, identity, request.id);
      await checkDependencies(transaction, identity, request.content);
      const record = makeRecord(identity, request.id, current.revision + 1, request.content, false);
      await transaction.unsafe(CatalogSql.advance, [
        identity.workspaceId,
        request.id,
        record.revision,
        false,
      ]);
      return save(transaction, identity, request, record, CatalogAction.update);
    });
  }

  async delete(caller: Identity, input: unknown): Promise<CatalogRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DeleteCatalogSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(transaction, identity, request.requestKey, digest(request));
      if (previous !== null) return previous;
      const current = await lockCurrent(
        transaction,
        identity,
        request.id,
        request.expectedRevision,
      );
      const readable = await checkReadable(transaction, identity, request.id);
      const record = makeRecord(identity, request.id, current.revision + 1, readable.content, true);
      await transaction.unsafe(CatalogSql.advance, [
        identity.workspaceId,
        request.id,
        record.revision,
        true,
      ]);
      return save(transaction, identity, request, record, CatalogAction.delete);
    });
  }

  async get(caller: Identity, input: unknown): Promise<CatalogRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ReadCatalogSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return read(transaction, identity, request.id, request.revision);
    });
  }

  async events(caller: Identity, input: unknown): Promise<EventPage> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ReadEventsSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const rows = await transaction.unsafe(EventSql.read, [
        identity.workspaceId,
        request.after,
        identity.identityId,
        request.limit,
        identity.contextId ?? ProjectSettings.defaultContext,
      ]);
      const [row] = EventRowsSchema.parse(rows);
      if (row === undefined) throw new RangeError(CatalogMessages.missing);
      return row.page;
    });
  }

  async telemetry(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ReadTelemetrySchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const rows = await transaction.unsafe(DashboardSettings.telemetryRead, [
        identity.workspaceId,
        request.signal,
        request.before,
        request.limit,
        identity.identityId,
        identity.contextId ?? ProjectSettings.defaultContext,
      ]);
      return TelemetryRowsSchema.parse(rows);
    });
  }

  async list(caller: Identity, input: unknown): Promise<CatalogRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ListCatalogSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const rows = await transaction.unsafe(CatalogSql.list, [
        identity.workspaceId,
        request.kind,
        request.after,
        identity.identityId,
        request.search,
        request.limit,
        request.scope,
        request.projectId,
        identity.contextId ?? ProjectSettings.defaultContext,
      ]);
      return CatalogRowsSchema.parse(rows).map((row) => row.record);
    });
  }
}

async function seedWorkSkill(transaction: Transaction, identity: Identity): Promise<void> {
  const request = CreateCatalogSchema.parse({
    requestKey: BuiltinCatalog.workSkillKey,
    content: {
      kind: CatalogKind.skill,
      title: TitanWorkSkillTitle,
      instructions: TitanWorkSkill,
      dependencies: [],
    },
  });
  const record = makeRecord(identity, BuiltinCatalog.workSkillId, 1, request.content, false);
  await transaction.unsafe(CatalogSql.create, [
    identity.workspaceId,
    record.id,
    record.content.kind,
  ]);
  await save(transaction, identity, request, record, CatalogAction.create);
}

async function replay(
  transaction: Transaction,
  identity: Identity,
  key: string,
  fingerprint: string,
): Promise<CatalogRecord | null> {
  const lock = [identity.workspaceId, identity.identityId, key].join(Text.colon);
  await transaction.unsafe(CatalogSql.requestLock, [lock]);
  const rows = await transaction.unsafe(CatalogSql.requestRead, [
    identity.workspaceId,
    identity.identityId,
    key,
  ]);
  const previous = RequestRowsSchema.parse(rows)[0];
  if (previous === undefined) return null;
  if (previous.digest !== fingerprint) failConflict();
  await lockWritable(transaction, identity, previous.response.id);
  await read(transaction, identity, previous.response.id, previous.response.revision);
  return previous.response;
}

async function lockWritable(transaction: Transaction, identity: Identity, id: string) {
  const rows = await queryBeforeDeadline(
    transaction.unsafe(CatalogSql.current, [identity.workspaceId, id]),
  );
  const current = CurrentRowsSchema.parse(rows)[0];
  if (current === undefined) failMissing();
  const access = ItemWriteRowsSchema.parse(
    await transaction.unsafe(ItemAccessSql.write, [
      identity.workspaceId,
      id,
      identity.identityId,
      identity.contextId ?? ProjectSettings.defaultContext,
    ]),
  )[0];
  if (access === undefined) failMissing();
  await checkItemProjectWrite(transaction, identity, access.content);
  return { ...current, ...access };
}

async function lockCurrent(
  transaction: Transaction,
  identity: Identity,
  id: string,
  revision: number,
) {
  const current = await lockWritable(transaction, identity, id);
  if (current.retired) failMissing();
  if (current.revision !== revision) failConflict();
  return current;
}

async function checkDependencies(
  transaction: Transaction,
  identity: Identity,
  content: CatalogContent,
): Promise<void> {
  for (const reference of dependencies(content)) {
    const rows = await transaction.unsafe(CatalogSql.dependency, [
      identity.workspaceId,
      reference.id,
      reference.revision,
      identity.identityId,
      identity.contextId ?? ProjectSettings.defaultContext,
    ]);
    if (DependencyRowsSchema.parse(rows)[0]?.kind !== reference.kind) failDependencies();
  }
}

async function checkReadable(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<CatalogRecord> {
  return read(transaction, identity, id, null);
}

function makeRecord(
  identity: Identity,
  id: string,
  revision: number,
  content: CatalogContent,
  retired: boolean,
): CatalogRecord {
  return {
    id,
    revision,
    content,
    workspaceId: identity.workspaceId,
    authorId: identity.identityId,
    digest: digest(content),
    state: retired ? CatalogState.retired : CatalogState.draft,
  };
}

async function save(
  transaction: Transaction,
  identity: Identity,
  request: CatalogCreate | CatalogUpdate | CatalogDelete,
  record: CatalogRecord,
  action: string,
): Promise<CatalogRecord> {
  await transaction.unsafe(CatalogSql.revision, [
    identity.workspaceId,
    record.id,
    record.revision,
    identity.identityId,
    record.digest,
    record.content,
  ]);
  await transaction.unsafe(CatalogSql.requestLock, [
    EventSettings.lockPrefix + identity.workspaceId,
  ]);
  await transaction.unsafe(CatalogSql.event, [
    identity.workspaceId,
    identity.identityId,
    action,
    record.id,
    record.revision,
  ]);
  await saveRequest(transaction, identity, request, record);
  return record;
}

async function findDuplicate(
  transaction: Transaction,
  identity: Identity,
  content: CatalogContent,
): Promise<CatalogRecord | null> {
  const fingerprint = digest(content);
  await transaction.unsafe(CatalogSql.requestLock, [
    [identity.workspaceId, identity.identityId, fingerprint].join(Text.colon),
  ]);
  const rows = DuplicateRowsSchema.parse(
    await transaction.unsafe(CatalogSql.duplicate, [
      identity.workspaceId,
      identity.identityId,
      fingerprint,
      identity.contextId ?? ProjectSettings.defaultContext,
    ]),
  );
  const existing = rows[0];
  return existing ? read(transaction, identity, existing.id, null) : null;
}

async function saveRequest(
  transaction: Transaction,
  identity: Identity,
  request: CatalogCreate | CatalogUpdate | CatalogDelete,
  record: CatalogRecord,
): Promise<void> {
  await transaction.unsafe(CatalogSql.requestSave, [
    identity.workspaceId,
    identity.identityId,
    request.requestKey,
    digest(request),
    record,
  ]);
}

function failMissing(): never {
  throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
}

function failConflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}
