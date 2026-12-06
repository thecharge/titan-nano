import type { Catalog } from "@titan/catalog";
import { Limits, RunLimits } from "@titan/constants";
import type { Identity, PinnedReference } from "@titan/types";
import { skill } from "./catalog.ts";
import { withPeople } from "./people.ts";

async function savedInput(catalog: Catalog, identity: Identity, dependencies: PinnedReference[]) {
  return catalog.create(identity, {
    requestKey: crypto.randomUUID(),
    content: { ...skill(), dependencies },
  });
}

async function repeatedRunInputs(catalog: Catalog, identity: Identity, mode: string) {
  const first = await savedInput(catalog, identity, []);
  const repeated = Array.from({ length: Limits.references }, () => ({ id: first.id, revision: 1 }));
  const second = await savedInput(catalog, identity, repeated);
  const third = await savedInput(
    catalog,
    identity,
    mode === "depth"
      ? Array.from({ length: Limits.references }, () => ({ id: second.id, revision: 1 }))
      : repeated,
  );
  return mode === "depth" ? [third, third] : [second, third];
}

async function linearRunInputs(catalog: Catalog, identity: Identity, extra: number) {
  let latest = await savedInput(catalog, identity, []);
  for (let index = 1; index < RunLimits.inputs + extra; index++)
    latest = await savedInput(catalog, identity, [{ id: latest.id, revision: 1 }]);
  return [latest, latest];
}

export async function boundedRunInputs(mode: string) {
  return withPeople(async (catalog, identity) => {
    const records =
      mode === "fanout" || mode === "depth"
        ? await repeatedRunInputs(catalog, identity, mode)
        : await linearRunInputs(
            catalog,
            identity,
            mode === "over-one" ? 1 : mode === "over-two" ? 2 : mode === "at-limit" ? 0 : -1,
          );
    const workflow = await catalog.create(identity, {
      requestKey: "workflow",
      content: {
        kind: "workflow",
        title: "Bounded input graph",
        steps: Array.from({ length: RunLimits.steps }, (_, index) => ({
          key: `step-${index}`,
          skill: { id: records[index % records.length]?.id, revision: 1 },
          persona: null,
          after: [],
        })),
      },
    });
    const input = {
      requestKey: "start",
      workflow: { id: workflow.id, revision: 1 },
      brief: "Pin the unique inputs before work starts.",
    };
    const run = await catalog.runs.start(identity, input);
    const replay = await catalog.runs.start(identity, input);
    return {
      inputs: run.inputs.length,
      unique: new Set(run.inputs.map((record) => `${record.id}:${record.revision}`)).size,
      steps: run.steps.length,
      replay: replay.id === run.id && replay.revision === run.revision,
    };
  });
}

export async function refusedRunShape(mode: string) {
  return withPeople(async (catalog, identity) => {
    const saved = await savedInput(catalog, identity, []);
    const workflow =
      mode === "wrong-kind"
        ? saved
        : await catalog.create(identity, {
            requestKey: "workflow",
            content: {
              kind: "workflow",
              title: "Refused workflow shape",
              steps: Array.from(
                { length: mode === "empty" ? 0 : RunLimits.steps + 1 },
                (_, index) => ({
                  key: `step-${index}`,
                  skill: { id: saved.id, revision: 1 },
                  persona: null,
                  after: [],
                }),
              ),
            },
          });
    return catalog.runs.start(identity, {
      requestKey: "start",
      workflow: { id: workflow.id, revision: 1 },
      brief: "Refuse invalid work before dispatch.",
    });
  });
}
