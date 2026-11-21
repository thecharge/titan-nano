import assert from "node:assert/strict";
import { join } from "node:path";
import { CodexBackend } from "@titan/backend-codex";
import { Backend, type SnapshotMutation, type VendorStubMode } from "@titan/constants";
import { RequestTurnMessage } from "@titan/messages";
import {
  observeVendorContinuation,
  observeVendorIdentity,
  observeVendorIsolation,
  observeVendorRecovery,
  observeVendorSession,
  observeVendorSessionBytes,
} from "@titan/test-factories";
import { withTemporaryDirectory } from "@titan/test-framework/files";
import {
  AgentRequestSchema,
  type AgentSession,
  type AgentSpec,
  AgentTurnSchema,
  ObjectSchema,
} from "@titan/types";
import { requestTurnOutputSchema } from "@titan/workflow";
import { codex } from "./adapter-contract.ts";

function backend() {
  const executable = join(import.meta.dir, "../fixtures/vendors/codex-0.171.0.mjs");
  return new CodexBackend(undefined, { executable });
}

export async function codexTransport(resume: boolean, mode: VendorStubMode) {
  return withTemporaryDirectory(async (cwd) => observeVendorSession(backend(), cwd, resume, mode));
}

export async function codexIsolation(cancel: boolean, reverse: boolean) {
  return withTemporaryDirectory(async (cwd) =>
    observeVendorIsolation(backend(), cwd, cancel, reverse),
  );
}

export async function codexContinuation(separate: boolean, mutation: SnapshotMutation) {
  return withTemporaryDirectory(async (cwd) =>
    observeVendorContinuation(backend(), cwd, separate, mutation),
  );
}

export async function codexRecovery(restart: boolean, allowance: number, task?: string) {
  return withTemporaryDirectory(async (cwd) =>
    observeVendorRecovery(() => backend(), Backend.Codex, cwd, restart, allowance, task),
  );
}

export async function codexIdentity(separate: boolean, mode: VendorStubMode) {
  return withTemporaryDirectory(async (cwd) =>
    observeVendorIdentity(backend(), cwd, separate, mode),
  );
}

export async function codexFixtureBytes(oversized: boolean, resume: boolean) {
  return withTemporaryDirectory(async (cwd) => {
    const result = await observeVendorSessionBytes(backend(), cwd, oversized, resume);
    return { completed: result.completed, calls: result.calls, stopped: result.stopped };
  });
}

function responseEvents(response: unknown) {
  return [
    { type: "thread.started", thread_id: "native-request" },
    { type: "item.completed", item: { type: "agent_message", text: JSON.stringify(response) } },
    { type: "turn.completed", usage: { input_tokens: 1, output_tokens: 1 } },
  ];
}

function scopeHashSchema(value: unknown) {
  const schema = ObjectSchema.parse(value);
  const properties = ObjectSchema.parse(schema.properties);
  const requests = ObjectSchema.parse(properties.requests);
  const items = ObjectSchema.parse(requests.items);
  const scope = ObjectSchema.parse(ObjectSchema.parse(items.properties).scope);
  return ObjectSchema.parse(ObjectSchema.parse(scope.properties).content_hashes);
}

async function send(session: AgentSession, prompt: string) {
  return session.send(prompt, async () => {}, new AbortController().signal);
}

export async function codexRequestSchema(hashes: unknown, ordinary = false) {
  const output_schema = ordinary
    ? {
        type: "object",
        properties: {
          result: { type: "string" },
          requests: { type: "array", items: AgentRequestSchema.toJSONSchema() },
        },
        required: ["result", "requests"],
        additionalProperties: false,
      }
    : requestTurnOutputSchema(null);
  const spec: AgentSpec = {
    run_id: "run",
    invocation_id: "worker",
    execution_id: "execution",
    cwd: "/tmp",
    role: ordinary ? "Transport contract role" : RequestTurnMessage.Role,
    model: null,
    tools: [],
    output_schema,
    writable: false,
    max_turns: 1,
  };
  const response = {
    result: ordinary ? "ordinary result" : null,
    requests: [
      {
        kind: "resource",
        scope: {
          operation: "read",
          resource: "reference",
          content_hashes: hashes,
          arguments: [],
          environment_names: [],
        },
        expires_at: 1000,
      },
    ],
  };
  const events = responseEvents(response);
  const capture: Record<string, unknown> = {};
  const adapter = new CodexBackend(codex(events, capture));
  const waiting = await send(await adapter.start(spec), "Read the reference");
  const sent = ObjectSchema.parse(capture.turn).outputSchema;
  if (ordinary) {
    assert.deepEqual(sent, output_schema);
    assert.deepEqual(waiting.json, response);
    return { ordinary: true };
  }
  const hashSchema = scopeHashSchema(sent);
  assert.equal(hashSchema.type, "array");
  assert.equal(Object.hasOwn(hashSchema, "propertyNames"), false);
  assert.equal(scopeHashSchema(output_schema).type, "object");
  const turn = AgentTurnSchema.parse(waiting.json);
  assert.equal(turn.requests[0]?.scope.resource, "reference");
  const decision = { request_id: "read-reference", answer: { decision: "approve" } };
  const continuation = JSON.stringify({ request_answers: [decision] });
  events.splice(0, events.length, ...responseEvents({ result: "Reference read", requests: [] }));
  const completed = await send(await adapter.resume(waiting.session_id, spec), continuation);
  assert.equal(capture.resume, "native-request");
  assert.equal(completed.session_id, waiting.session_id);
  assert.deepEqual(AgentTurnSchema.parse(completed.json), {
    result: "Reference read",
    requests: [],
  });
  assert.deepEqual(JSON.parse(String(capture.prompt).split("\n").at(-1) ?? ""), {
    request_answers: [decision],
  });
  return turn.requests[0]?.scope.content_hashes;
}
