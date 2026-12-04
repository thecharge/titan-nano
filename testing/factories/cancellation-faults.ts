import { spyOn } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Catalog } from "@titan/catalog";
import { CatalogSql, Lifecycle } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { FixtureDatabase } from "./catalog.ts";
import { parentCommand } from "./local-command.ts";
import { serverFixture } from "./server.ts";

export async function blockedHealthRead(mode: string) {
  const fixture = await serverFixture();
  const root = await mkdtemp(join(tmpdir(), "titan-health-timeout-"));
  const setup = await parentCommand(["entry", "bootstrap", root], {
    TITAN_DATABASE_URL: FixtureDatabase.url,
    TITAN_PORT: String(fixture.server.port),
  });
  if (setup.code) throw new Error("Health fixture setup failed");
  const original = fixture.database.unsafe;
  const access = spyOn(fixture.database, "unsafe").mockImplementation((query, values) => {
    if (mode === "access" && query === CatalogSql.membership)
      return Reflect.apply(original, fixture.database, ["SELECT pg_sleep(15)"]);
    return Reflect.apply(original, fixture.database, [query, values]);
  });
  const create = Bun.SQL;
  const descriptor = Object.getOwnPropertyDescriptor(Bun, "SQL");
  Object.defineProperty(Bun, "SQL", {
    value: new Proxy(create, {
      construct(target, args) {
        const database = Reflect.construct(target, args);
        const unsafe = database.unsafe;
        database.unsafe = (query: string, values: unknown[]) =>
          query === Lifecycle.ping
            ? Reflect.apply(unsafe, database, ["SELECT pg_sleep(15)"])
            : Reflect.apply(unsafe, database, [query, values]);
        return database;
      },
    }),
  });
  const started = performance.now();
  try {
    if (mode === "access") {
      const denied = await new Catalog(fixture.database).checkAccess(fixture.identity).then(
        () => false,
        () => true,
      );
      return { failed: denied, elapsed: performance.now() - started };
    }
    const result = await parentCommand(["entry", "doctor", root]);
    return {
      failed: result.code === 1 && JSON.parse(result.stdout).database.status === "needs-attention",
      elapsed: performance.now() - started,
    };
  } finally {
    if (descriptor) Object.defineProperty(Bun, "SQL", descriptor);
    access.mockRestore();
    await fixture.server.stop(true);
    await fixture.telemetry.shutdown();
    await fixture.database.close({ timeout: 1 });
    await rm(root, { recursive: true, force: true });
  }
}

export async function cancelledRetryRegistration() {
  const controller = new AbortController();
  let signal: AbortSignal | undefined;
  let armed = false;
  const addEventListener = AbortSignal.prototype.addEventListener;
  const listener = spyOn(AbortSignal.prototype, "addEventListener").mockImplementation(function (
    this: AbortSignal,
    ...args: Parameters<typeof addEventListener>
  ) {
    if (armed && this === signal && args[0] === "abort") {
      armed = false;
      controller.abort(new Error("Retry was cancelled during registration"));
    }
    return Reflect.apply(addEventListener, this, args);
  });
  const fetch = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(
      async (
        _input: Parameters<typeof globalThis.fetch>[0],
        init?: Parameters<typeof globalThis.fetch>[1],
      ) => {
        signal = init?.signal ?? undefined;
        return new Response(
          new ReadableStream({
            cancel() {
              armed = true;
            },
          }),
          { status: 503 },
        );
      },
      { preconnect: globalThis.fetch.preconnect },
    ),
  );
  const started = performance.now();
  try {
    const failed = await new TitanClient({
      origin: "http://127.0.0.1:7733",
      retryDelayMs: 2000,
      maxAttempts: 2,
    })
      .call("catalog.list", {}, controller.signal)
      .then(
        () => false,
        () => true,
      );
    return { failed, elapsed: performance.now() - started, aborted: controller.signal.aborted };
  } finally {
    listener.mockRestore();
    fetch.mockRestore();
  }
}

export async function sdkNetworkFailure(mode: string) {
  let requests = 0;
  const fetch = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(
      async () => {
        requests++;
        if (mode === "type") throw new TypeError("Synthetic network failure");
        throw new Error("Synthetic application failure");
      },
      { preconnect: globalThis.fetch.preconnect },
    ),
  );
  try {
    const failed = await new TitanClient({
      origin: "http://127.0.0.1:7733",
      retryDelayMs: 1,
      maxAttempts: 3,
    })
      .call("catalog.list", {})
      .then(
        () => false,
        () => true,
      );
    return { failed, requests };
  } finally {
    fetch.mockRestore();
  }
}
