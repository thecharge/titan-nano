import {
  ActiveRunStates,
  CatalogKind,
  CatalogSql,
  CatalogState,
  ErrorCode,
  RunField,
  RunLimits,
  RunOperations,
  RunSql,
  RunState,
  StepState,
  TextSymbol,
} from "@titan/constants";
import { RunMessages } from "@titan/messages";
import {
  type CatalogRecord,
  type Database,
  EventPageSchema,
  type Identity,
  RequestIdentitySchema,
  RunCapacitySchema,
  type RunChange,
  RunChangeSchema,
  RunClaimSchema,
  RunEventsSchema,
  RunFinishSchema,
  RunListSchema,
  type RunOwner,
  RunReadSchema,
  type RunRecord,
  RunRecordSchema,
  RunRenewSchema,
  RunReplayRowsSchema,
  RunRowsSchema,
  RunStartSchema,
  type RunStep,
  type Transaction,
} from "@titan/types";
import { authorize, read } from "./access.ts";
import { acceptLease } from "./lease.ts";
import { CatalogError, checkWorkflow, dependencies, digest } from "./validation.ts";

export class WorkflowRuns {
  constructor(private readonly database: Database) {}

  async start(caller: Identity, input: unknown): Promise<RunRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = RunStartSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(transaction, identity, request.requestKey, request);
      if (previous) return checked(transaction, identity, previous);
      await transaction.unsafe(CatalogSql.requestLock, [
        RunOperations.start + identity.workspaceId,
      ]);
      const capacity = RunCapacitySchema.parse(
        await transaction.unsafe(RunSql.capacity, [identity.workspaceId, identity.identityId]),
      );
      if ((capacity[0]?.count ?? RunLimits.active) >= RunLimits.active)
        throw new CatalogError(ErrorCode.unavailable, RunMessages.capacity);
      const workflow = admitted(
        await read(transaction, identity, request.workflow.id, request.workflow.revision),
      );
      if (
        workflow.content.kind !== CatalogKind.workflow ||
        workflow.content.steps.length === 0 ||
        workflow.content.steps.length > RunLimits.steps
      )
        throw new CatalogError(ErrorCode.dependencies, RunMessages.invalid);
      checkWorkflow(workflow.content);
      const inputs = await pinnedInputs(transaction, identity, workflow);
      const steps: RunStep[] = [];
      for (const step of workflow.content.steps) {
        steps.push({
          key: step.key,
          after: step.after,
          skill: await read(transaction, identity, step.skill.id, step.skill.revision),
          persona: step.persona
            ? await read(transaction, identity, step.persona.id, step.persona.revision)
            : null,
          state: StepState.queued,
          attempts: 0,
          actorId: null,
          sessionId: null,
          harness: null,
          token: null,
          expiresAt: null,
          output: null,
        });
      }
      const record = RunRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        workflow,
        inputs,
        participants: [...new Set(request.participants)],
        brief: request.brief,
        state: RunState.queued,
        steps,
        history: [
          {
            revision: 1,
            actorId: identity.identityId,
            action: RunOperations.start,
            step: null,
            time: Date.now(),
            output: null,
            sessionId: null,
            attempt: 0,
          },
        ],
      });
      checkedSize(record);
      await transaction.unsafe(RunSql.create, [
        identity.workspaceId,
        record.id,
        identity.identityId,
        record,
      ]);
      await receipt(transaction, identity, request.requestKey, request, record);
      return record;
    });
  }

  async events(caller: Identity, input: unknown) {
    const request = RunEventsSchema.parse(input);
    const record = await this.read(caller, { id: request.id });
    const history = record.history
      .filter((event) => BigInt(event.revision) > BigInt(request.after))
      .slice(0, request.limit);
    return EventPageSchema.parse({
      events: history.map((event) => ({
        sequence: String(event.revision),
        workspaceId: record.workspaceId,
        authorId: event.actorId,
        action: event.action,
        entryId: record.id,
        revision: event.revision,
      })),
      cursor: history.length ? String(history.at(-1)?.revision) : request.after,
    });
  }

  async read(caller: Identity, input: unknown): Promise<RunRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = RunReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return load(transaction, identity, request.id);
    });
  }

  async list(caller: Identity, input: unknown): Promise<RunRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = RunListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const rows = RunRowsSchema.parse(
        await transaction.unsafe(RunSql.list, [
          identity.workspaceId,
          identity.identityId,
          request.after,
          request.state,
          request.limit,
        ]),
      );
      const result: RunRecord[] = [];
      for (const row of rows) {
        const visible = await checked(transaction, identity, row.record).catch((error: unknown) =>
          hidden(error),
        );
        if (visible) result.push(visible);
      }
      return result;
    });
  }

  async claim(caller: Identity, input: unknown): Promise<RunRecord> {
    const request = RunClaimSchema.parse(input);
    return this.change(caller, request, RunOperations.claim, async (record, identity) => {
      const step = readyStep(record, request.step);
      if (step.attempts >= RunLimits.attempts) {
        step.state = StepState.failed;
        step.token = null;
        step.expiresAt = null;
        step.output = RunMessages.lostClaim;
        record.state = RunState.failed;
        return;
      }
      step.state = StepState.running;
      step.attempts++;
      step.actorId = identity.identityId;
      step.sessionId = request.sessionId;
      step.harness = request.harness;
      step.token = crypto.randomUUID();
      step.expiresAt = Math.min(
        (record.history[0]?.time ?? 0) + RunLimits.maximumRuntimeMs,
        Date.now() + request.leaseSeconds * RunLimits.milliseconds,
      );
      record.state = RunState.running;
    });
  }

  async finish(caller: Identity, input: unknown): Promise<RunRecord> {
    const request = RunFinishSchema.parse(input);
    return this.change(caller, request, RunOperations.finish, async (record, identity) => {
      const step = ownedStep(record, identity, request);
      step.state = request.success
        ? StepState.reported
        : step.attempts >= RunLimits.attempts
          ? StepState.failed
          : StepState.queued;
      step.output = request.output;
      step.token = null;
      step.expiresAt = null;
      record.state = runState(record);
    });
  }

  async renew(caller: Identity, input: unknown): Promise<RunRecord> {
    const request = RunRenewSchema.parse(input);
    return this.change(caller, request, RunOperations.renew, async (record, identity) => {
      const step = ownedStep(record, identity, request);
      const deadline = (record.history[0]?.time ?? 0) + RunLimits.maximumRuntimeMs;
      if (Date.now() >= deadline) conflict();
      step.expiresAt = Math.min(
        deadline,
        Math.max(step.expiresAt ?? 0, Date.now() + request.leaseSeconds * RunLimits.milliseconds),
      );
    });
  }

  async cancel(caller: Identity, input: unknown): Promise<RunRecord> {
    return this.change(
      caller,
      RunChangeSchema.parse(input),
      RunOperations.cancel,
      async (record, identity) => {
        if (record.ownerId !== identity.identityId)
          throw new CatalogError(ErrorCode.denied, RunMessages.conflict);
        record.state = RunState.cancelled;
        for (const step of record.steps) {
          if (step.state !== StepState.reported) step.state = StepState.cancelled;
          step.token = null;
          step.expiresAt = null;
        }
      },
    );
  }

  private async change(
    caller: Identity,
    input: RunChange,
    action: string,
    mutate: (record: RunRecord, identity: Identity) => Promise<void>,
  ): Promise<RunRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = input;
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(transaction, identity, request.requestKey, input);
      if (previous) return checked(transaction, identity, previous);
      const record = await load(transaction, identity, request.id);
      if (
        record.revision !== request.expectedRevision ||
        !ActiveRunStates.some((state) => state === record.state)
      )
        conflict();
      await mutate(record, identity);
      if (
        record.history.length >= RunLimits.events &&
        ActiveRunStates.some((state) => state === record.state)
      )
        throw new CatalogError(ErrorCode.unavailable, RunMessages.historyFull);
      record.revision++;
      const step = RunClaimSchema.shape.step.safeParse(Reflect.get(Object(input), RunField.step));
      const changedStep = record.steps.find((entry) => step.success && entry.key === step.data);
      record.history.push({
        revision: record.revision,
        actorId: identity.identityId,
        action,
        step: step.success ? step.data : null,
        time: Date.now(),
        output: action === RunOperations.finish ? (changedStep?.output ?? null) : null,
        sessionId: changedStep?.sessionId ?? null,
        attempt: changedStep?.attempts ?? 0,
      });
      checkedSize(record);
      await transaction.unsafe(RunSql.update, [
        identity.workspaceId,
        record.id,
        record.revision,
        record,
      ]);
      await receipt(transaction, identity, request.requestKey, input, record);
      return record;
    });
  }
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, RunMessages.conflict);
}
function ownedStep(record: RunRecord, identity: Identity, request: RunOwner): RunStep {
  const step = record.steps.find((entry) => entry.key === request.step);
  if (!step) conflict();
  if (
    !acceptLease({
      running: step.state === StepState.running,
      actor: step.actorId ?? TextSymbol.Empty,
      caller: identity.identityId,
      session: step.sessionId ?? TextSymbol.Empty,
      expectedSession: request.sessionId,
      token: step.token ?? TextSymbol.Empty,
      expectedToken: request.token,
      expiresAt: BigInt(step.expiresAt ?? 0),
      now: BigInt(Date.now()),
      startedAt: BigInt(record.history[0]?.time ?? 0),
      maximumRuntime: BigInt(RunLimits.maximumRuntimeMs),
    })
  )
    conflict();
  return step;
}
function hidden(error: unknown): null {
  if (error instanceof CatalogError && error.code === ErrorCode.missing) return null;
  throw error;
}
async function load(transaction: Transaction, identity: Identity, id: string): Promise<RunRecord> {
  const record = RunRowsSchema.parse(
    await transaction.unsafe(RunSql.read, [identity.workspaceId, id, identity.identityId]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, RunMessages.missing);
  return checked(transaction, identity, record);
}
async function checked(
  transaction: Transaction,
  identity: Identity,
  record: RunRecord,
): Promise<RunRecord> {
  for (const input of [record.workflow, ...record.inputs])
    await read(transaction, identity, input.id, input.revision);
  return record;
}
async function pinnedInputs(
  transaction: Transaction,
  identity: Identity,
  workflow: CatalogRecord,
): Promise<CatalogRecord[]> {
  const records = new Map<string, CatalogRecord>();
  const pending = dependencies(workflow.content);
  while (pending.length) {
    const reference = pending.shift();
    if (!reference) break;
    const key = JSON.stringify(reference);
    if (records.has(key)) continue;
    const record = admitted(await read(transaction, identity, reference.id, reference.revision));
    records.set(key, record);
    const children = dependencies(record.content);
    if (records.size + pending.length + children.length > RunLimits.inputs)
      throw new CatalogError(ErrorCode.dependencies, RunMessages.invalid);
    pending.push(...children);
  }
  return [...records.values()];
}
function admitted(record: CatalogRecord): CatalogRecord {
  if (record.state === CatalogState.retired)
    throw new CatalogError(ErrorCode.dependencies, RunMessages.retired);
  return record;
}
function readyStep(record: RunRecord, key: string): RunStep {
  const step = record.steps.find((entry) => entry.key === key);
  if (
    !step ||
    (step.state !== StepState.queued &&
      !(step.state === StepState.running && (step.expiresAt ?? 0) <= Date.now()))
  )
    conflict();
  if (
    !step.after.every((dependency) =>
      record.steps.some((entry) => entry.key === dependency && entry.state === StepState.reported),
    )
  )
    conflict();
  if (Date.now() - (record.history[0]?.time ?? 0) >= RunLimits.maximumRuntimeMs) conflict();
  return step;
}
function runState(record: RunRecord) {
  if (record.steps.some((step) => step.state === StepState.failed)) return RunState.failed;
  if (record.steps.every((step) => step.state === StepState.reported)) return RunState.reported;
  if (record.steps.some((step) => step.state === StepState.running)) return RunState.running;
  return RunState.queued;
}
async function replay(
  transaction: Transaction,
  identity: Identity,
  key: string,
  input: unknown,
): Promise<RunRecord | null> {
  await transaction.unsafe(CatalogSql.requestLock, [
    JSON.stringify([RunLimits.view, identity.workspaceId, identity.identityId, key]),
  ]);
  const previous = RunReplayRowsSchema.parse(
    await transaction.unsafe(RunSql.requestRead, [identity.workspaceId, identity.identityId, key]),
  )[0];
  if (previous && previous.digest !== digest(input)) conflict();
  return previous?.response ?? null;
}
async function receipt(
  transaction: Transaction,
  identity: Identity,
  key: string,
  input: unknown,
  record: RunRecord,
): Promise<void> {
  await transaction.unsafe(RunSql.requestSave, [
    identity.workspaceId,
    identity.identityId,
    key,
    digest(input),
    record,
  ]);
}

function checkedSize(record: RunRecord): void {
  RunRecordSchema.parse(record);
  const limit =
    RunLimits.maximumBytes +
    (ActiveRunStates.some((state) => state === record.state) ? 0 : RunLimits.finalBytes);
  if (new TextEncoder().encode(JSON.stringify(record)).byteLength > limit)
    throw new CatalogError(ErrorCode.dependencies, RunMessages.bytesFull);
}
