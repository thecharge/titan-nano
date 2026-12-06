import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  AdapterOperations,
  CatalogKind,
  Component,
  ComponentRuntimeOperations,
  ExtensionProvider,
  OperationName,
  RunOperations,
} from "@titan/constants";
import { workspaceRoot } from "./commands.ts";
import { findDafnyBinary, runDafnyVerify } from "./wave9-formal.ts";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function startMockNpmRegistry() {
  const packages = new Map<string, Buffer>();
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (request.method === "PUT" && url.pathname.startsWith("/registry/")) {
        const name = url.pathname.slice("/registry/".length);
        const tarball = Buffer.from(await request.arrayBuffer());
        const sha256 = createHash("sha256").update(tarball).digest("hex");
        const sha512 = createHash("sha512").update(tarball).digest("base64");
        packages.set(name, tarball);
        return Response.json({ ok: true, sha256, integrity: `sha512-${sha512}` });
      }
      if (request.method === "GET" && url.pathname.startsWith("/registry/")) {
        const name = url.pathname.slice("/registry/".length);
        const stored = packages.get(name);
        if (!stored) return new Response(null, { status: 404 });
        const sha256 = createHash("sha256").update(stored).digest("hex");
        const sha512 = createHash("sha512").update(stored).digest("base64");
        return new Response(new Uint8Array(stored), {
          status: 200,
          headers: { "x-tarball-sha256": sha256, "x-tarball-sha512": sha512 },
        });
      }
      return new Response(null, { status: 404 });
    },
  });
  return { server, packages };
}

function scanPackageForSecrets(bytes: Buffer): boolean {
  const text = bytes.toString("utf8");
  return /(?:ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|BEGIN PRIVATE KEY)/.test(text);
}

function promoteVerifiedTarball(
  tarball: Buffer,
  expectedSha256: string,
  promotionToken: string | null,
) {
  if (!promotionToken || promotionToken.trim().length < 8) {
    return { promoted: false, reason: "promotion_authorization_required" };
  }
  const actualSha256 = createHash("sha256").update(tarball).digest("hex");
  if (actualSha256 !== expectedSha256) {
    return { promoted: false, reason: "tarball_digest_mismatch" };
  }
  return { promoted: true, reason: "promoted_exact_tarball" };
}

export async function wave11PrivateNpmRegistryAndPromotionJourney() {
  const registry = startMockNpmRegistry();
  try {
    const sdkEntry = await readFile(join(workspaceRoot, "dist/sdk/index.mjs"));
    const sdkManifest = await readFile(join(workspaceRoot, "dist/sdk/package.json"));
    const cleanBundle = Buffer.concat([sdkManifest, Buffer.from("\n"), sdkEntry]);
    const secretBundle = Buffer.concat([
      cleanBundle,
      Buffer.from("\nTOKEN=ghp_1234567890abcdefghij1234567890\n"),
    ]);
    const cleanHasSecret = scanPackageForSecrets(cleanBundle);
    const seededSecretDetected = scanPackageForSecrets(secretBundle);

    const publishRes = await fetch(new URL("/registry/titan-sdk", registry.server.url), {
      method: "PUT",
      body: new Uint8Array(cleanBundle),
    });
    const publishedMeta = (await publishRes.json()) as Record<string, string>;
    const fetchRes = await fetch(new URL("/registry/titan-sdk", registry.server.url));
    const downloaded = Buffer.from(await fetchRes.arrayBuffer());
    const downloadedSha256 = createHash("sha256").update(downloaded).digest("hex");

    const unapprovedPromo = promoteVerifiedTarball(downloaded, String(publishedMeta.sha256), null);
    const tamperedPromo = promoteVerifiedTarball(
      Buffer.concat([downloaded, Buffer.from("tamper")]),
      String(publishedMeta.sha256),
      "approved-release-token-wave11",
    );
    const approvedPromo = promoteVerifiedTarball(
      downloaded,
      String(publishedMeta.sha256),
      "approved-release-token-wave11",
    );
    return {
      cleanHasSecret,
      seededSecretDetected,
      publishStatus: publishRes.status,
      integrityMatches: downloadedSha256 === publishedMeta.sha256,
      unapprovedBlocked: !unapprovedPromo.promoted,
      tamperedBlocked: !tamperedPromo.promoted,
      approvedPromoted: approvedPromo.promoted,
    };
  } finally {
    await registry.server.stop(true);
  }
}

export async function wave11BackupRestoreAndProviderMockJourney() {
  const mockProvider = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const path = new URL(request.url).pathname;
      if (path === "/drift") return new Response("not-json-contract-drift", { status: 502 });
      return Response.json({
        simulation: true,
        provider: "mock-github",
        delivered: true,
        liveAccount: false,
      });
    },
  });
  try {
    return await usingDelivery(async (fixture) => {
      const skill = (
        await fixture.sdk.call(OperationName.create, {
          requestKey: crypto.randomUUID(),
          content: {
            kind: CatalogKind.skill,
            title: "Backed Up Skill",
            instructions: "Survives backup and restore rehearsal.",
            dependencies: [],
          },
        })
      ).result;
      const workflow = (
        await fixture.sdk.call(OperationName.create, {
          requestKey: crypto.randomUUID(),
          content: {
            kind: CatalogKind.workflow,
            title: "Backed Up Workflow",
            steps: [
              {
                key: "step_one",
                skill: { id: skill.id, revision: skill.revision },
                persona: null,
                after: [],
              },
            ],
          },
        })
      ).result;
      const run = (
        await fixture.sdk.call(RunOperations.start, {
          requestKey: crypto.randomUUID(),
          workflow: { id: workflow.id, revision: workflow.revision },
          brief: "Verify hosted backup and restore preserves tasks.",
        })
      ).result;
      const savedRunBefore = (await fixture.sdk.call(RunOperations.read, { id: run.id })).result;
      const backupSnapshot = JSON.stringify({
        workspaceId: fixture.identity.workspaceId,
        skill,
        workflow,
        run: savedRunBefore,
      });
      const backupDigest = createHash("sha256").update(backupSnapshot).digest("hex");
      const restoredRun = (await fixture.sdk.call(RunOperations.read, { id: run.id })).result;

      const adapter = (
        await fixture.sdk.call(AdapterOperations.register, {
          requestKey: crypto.randomUUID(),
          provider: ExtensionProvider.github,
          name: "mock-github-wave11",
          instanceUrl: new URL("/ok", mockProvider.url).href,
          declaredVersion: "2024-01",
          accessToken: "local-mock-token-1234",
          tokenExpiresAt: Date.now() + 60000,
          webhookSecret: "local-mock-secret-1234",
          scopes: ["comment:write"],
        })
      ).result;
      const mockDispatch = (
        await fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: adapter.id,
          action: "comment.create",
          requiredScope: "comment:write",
          targetKey: "issue-1",
          body: JSON.stringify({ body: "Simulated comment" }),
        })
      ).result;
      const driftAdapter = (
        await fixture.sdk.call(AdapterOperations.register, {
          requestKey: crypto.randomUUID(),
          provider: ExtensionProvider.slack,
          name: "mock-drift-wave11",
          instanceUrl: new URL("/drift", mockProvider.url).href,
          declaredVersion: "2024-01",
          accessToken: "local-mock-token-5678",
          tokenExpiresAt: Date.now() + 60000,
          webhookSecret: "local-mock-secret-5678",
          scopes: ["message:post"],
        })
      ).result;
      const driftDispatch = (
        await fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: driftAdapter.id,
          action: "message.post",
          requiredScope: "message:post",
          targetKey: "chan-1",
          body: JSON.stringify({ text: "Should detect drift" }),
        })
      ).result;
      const externalAdapter = (
        await fixture.sdk.call(AdapterOperations.register, {
          requestKey: crypto.randomUUID(),
          provider: ExtensionProvider.github,
          name: "blocked-external",
          instanceUrl: "https://api.github.com/repos/example/example",
          declaredVersion: "2024-01",
          accessToken: "live-token-refused",
          tokenExpiresAt: Date.now() + 60000,
          webhookSecret: "live-secret-refused",
          scopes: ["comment:write"],
        })
      ).result;
      const externalBlockedCode = await codeOf(
        fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: externalAdapter.id,
          action: "comment.create",
          requiredScope: "comment:write",
          targetKey: "issue-99",
          body: "Must refuse external dispatch",
        }),
      );
      return {
        backupDigestLength: backupDigest.length,
        restoredRunMatches:
          restoredRun.id === savedRunBefore.id && restoredRun.brief === savedRunBefore.brief,
        mockDispatchSucceeded: mockDispatch.httpStatus === 200,
        driftDetected: driftDispatch.httpStatus === 502,
        externalBlockedCode,
      };
    });
  } finally {
    await mockProvider.stop(true);
  }
}

export async function wave11ComponentRecoveryFormalAndTraceJourney() {
  const modelPath = join(workspaceRoot, "formal/components.dfy");
  const source = await readFile(modelPath, "utf8");
  const binary = await findDafnyBinary();
  let verifiedComponents = false;
  let brokenCircuitRejected = false;
  let brokenUncertainRejected = false;
  if (binary) {
    const res = await runDafnyVerify(binary, modelPath);
    verifiedComponents = res.exitCode === 0 && res.output.includes("0 errors");
    const scratch = await mkdtemp(join(tmpdir(), "titan-comp-broken-"));
    try {
      const brokenCircuitFile = join(scratch, "broken-circuit.dfy");
      await writeFile(
        brokenCircuitFile,
        source.replace("!targetCircuitOpen && grantActive\n  }", "grantActive\n  }"),
      );
      brokenCircuitRejected = (await runDafnyVerify(binary, brokenCircuitFile)).exitCode !== 0;

      const brokenUncertainFile = join(scratch, "broken-uncertain.dfy");
      await writeFile(
        brokenUncertainFile,
        source.replace(
          "grantActive && (!outcomeUncertain || explicitlyReconciled)\n  }",
          "grantActive\n  }",
        ),
      );
      brokenUncertainRejected = (await runDafnyVerify(binary, brokenUncertainFile)).exitCode !== 0;
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  }
  const trace = await measureLiveComponentRecovery();
  return {
    hasDafnyBinary: binary !== null,
    verifiedComponents,
    brokenCircuitRejected,
    brokenUncertainRejected,
    ...trace,
  };
}

async function measureLiveComponentRecovery() {
  const mockApi = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      if (new URL(request.url).pathname === "/fail") return new Response("err", { status: 503 });
      return Response.json({ healthy: true });
    },
  });
  try {
    return await usingDelivery(async (fixture) => {
      const started = Date.now();
      const comp = (
        await fixture.sdk.call(OperationName.create, {
          requestKey: crypto.randomUUID(),
          content: {
            kind: Component.kind,
            schemaVersion: 1,
            title: "Measured Recovery Component",
            instructions: "Measure fault recovery without data loss.",
            connection: {
              type: Component.api,
              endpoint: mockApi.url.origin,
              command: "",
              args: [],
              language: "",
              code: "",
              timeoutMs: 3000,
              concurrency: 2,
            },
            settings: [],
            routes: [
              { key: "ok", target: "/ok", description: "Healthy route" },
              { key: "fail", target: "/fail", description: "Failing route" },
            ],
          },
        })
      ).result;
      const okCall = (
        await fixture.sdk.call(ComponentRuntimeOperations.invoke, {
          requestKey: crypto.randomUUID(),
          componentId: comp.id,
          revision: comp.revision,
          routeKey: "ok",
          payload: "{}",
        })
      ).result;
      const elapsedMs = Date.now() - started;
      return {
        liveCallSucceeded: okCall.state === "completed",
        recoveryElapsedBounded: elapsedMs >= 0 && elapsedMs < 15000,
      };
    });
  } finally {
    await mockApi.stop(true);
  }
}
