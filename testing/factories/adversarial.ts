import { type CatalogRecord, CatalogResultSchema } from "@titan/types";
import { skill } from "./catalog.ts";
import { api, serverFixture } from "./server.ts";

export function seededChoices(seed: number, count: number, maximum: number): number[] {
  if (
    !Number.isSafeInteger(seed) ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count > 64 ||
    !Number.isSafeInteger(maximum) ||
    maximum < 1 ||
    maximum > 64
  )
    throw new RangeError("Invalid bounded test seed.");
  let state = seed >>> 0;
  return Array.from({ length: count }, () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state % maximum;
  });
}

async function savedResponse(response: Response): Promise<CatalogRecord> {
  if (response.status !== 200) throw new Error(`Unexpected saved response: ${response.status}`);
  return CatalogResultSchema.parse(await response.json()).result;
}

export async function replayProperty(seed: number, changed: boolean) {
  const fixture = await serverFixture();
  const choices = seededChoices(seed, 12, 64);
  try {
    const records: boolean[] = [];
    for (const [index, choice] of choices.entries())
      records.push(await replayCase(fixture, `${seed}-${index}-${choice}`, changed));
    return records;
  } finally {
    await fixture.close();
  }
}

async function replayCase(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  key: string,
  changed: boolean,
): Promise<boolean> {
  const content = { ...skill(), title: `Seeded ${key}` };
  const first = await savedResponse(
    await api(fixture.server.url, "catalog.create", { requestKey: key, content }),
  );
  const response = await fetch(new URL("/api/v1/catalog.create", fixture.server.url), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(
      {
        content: { ...content, title: changed ? `Changed ${key}` : content.title },
        requestKey: key,
      },
      null,
      2,
    ),
  });
  const result = await response.json();
  if (changed)
    return response.status === 409 && Reflect.get(result, "error") === "REVISION_CONFLICT";
  return (
    response.status === 200 &&
    JSON.stringify(CatalogResultSchema.parse(result).result) === JSON.stringify(first)
  );
}

export async function fuzzRequests(seed: number, operation: string) {
  const fixture = await serverFixture();
  const cases: unknown[] = [
    null,
    true,
    17,
    "<script>private-marker</script>",
    [],
    { id: "' OR 1=1 --" },
    { requestKey: "fuzz", content: { kind: "missing" } },
    { limit: -1 },
  ];
  try {
    const before = await fixture.catalog.list(fixture.identity, {});
    const results: number[] = [];
    for (const choice of seededChoices(seed, 32, cases.length)) {
      const response = await api(fixture.server.url, operation, cases[choice]);
      const text = await response.text();
      results.push(
        response.status === 400 && !text.includes("postgres://") && !text.includes("private-marker")
          ? 400
          : response.status + 1000,
      );
    }
    return {
      results,
      unchanged:
        JSON.stringify(before) === JSON.stringify(await fixture.catalog.list(fixture.identity, {})),
    };
  } finally {
    await fixture.close();
  }
}

async function monkeyStep(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  record: CatalogRecord,
  choice: number,
) {
  if (choice % 2 === 0)
    return savedResponse(await api(fixture.server.url, "catalog.get", { id: record.id }));
  return savedResponse(
    await api(fixture.server.url, "catalog.update", {
      id: record.id,
      expectedRevision: record.revision,
      requestKey: crypto.randomUUID(),
      content: { ...record.content, title: `Seeded edit ${choice}` },
    }),
  );
}

export async function monkeyRequests(seed: number) {
  const fixture = await serverFixture();
  try {
    let record = await savedResponse(
      await api(fixture.server.url, "catalog.create", { requestKey: "monkey", content: skill() }),
    );
    let expectedRevision = 1;
    const checks: boolean[] = [];
    for (const choice of seededChoices(seed, 24, 64)) {
      record = await monkeyStep(fixture, record, choice);
      expectedRevision += choice % 2;
      checks.push(
        record.revision === expectedRevision && record.authorId === fixture.identity.identityId,
      );
    }
    return checks;
  } finally {
    await fixture.close();
  }
}
