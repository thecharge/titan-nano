import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { type Catalog, CatalogError } from "@titan/catalog";
import {
  ApiContract,
  DashboardAuthoringStyle,
  DashboardBuild,
  DashboardEditorStyle,
  DashboardInteractionStyle,
  DashboardLayoutStyle,
  DashboardRichStyle,
  DashboardRunStyle,
  DashboardSettings,
  DashboardStyle,
  Discovery,
  ErrorCode,
  ErrorStatus,
  EventOperations,
  EventSettings,
  Lifecycle,
  McpReadOnlyOperations,
  OperationName,
  ProjectDashboardStyle,
  SdkSettings,
  ServerSettings,
  TextSymbol,
} from "@titan/constants";
import { ServerMessages } from "@titan/messages";
import { parseTelemetryContext, type Telemetry } from "@titan/telemetry";
import {
  DiscoveryQuerySchema,
  type Identity,
  type OperationDefinition,
  type ServerBinding,
  ServerBindingSchema,
} from "@titan/types";
import { ZodError } from "zod";
import { RequestAccess } from "./auth.ts";
import { ServerContracts } from "./contracts.ts";
import { dashboard } from "./dashboard.ts";
import { dashboardBrowserSource } from "./dashboard-assets.ts" with { type: "macro" };
import { dashboardImage } from "./dashboard-docs.ts";
import { EventStreams } from "./events.ts";
import { saveProjectContext } from "./project-context.ts";
import { invoke, operations } from "./registry.ts";
import { sessionResponse } from "./session.ts";

export { verifyAccountToken } from "./auth.ts";
export { dashboardBrowserSource as buildDashboardAsset } from "./dashboard-assets.ts";
export { invoke, openapi, operations } from "./registry.ts";
export { stopLocal } from "./shutdown.ts";

export function serveLocal(
  catalog: Catalog,
  identity: Identity,
  telemetry: Telemetry,
  port = 0,
  binding: ServerBinding = {},
) {
  const settings = ServerBindingSchema.parse(binding);
  const registry = operations(
    catalog,
    (): string => settings.origin ?? server.url.origin,
    telemetry,
  );
  const contracts = new ServerContracts(registry);
  const access = new RequestAccess(catalog, identity);
  const events = new EventStreams((caller) => catalog.settings.effective(caller));
  const server = Bun.serve({
    hostname: settings.host,
    port,
    maxRequestBodySize: ServerSettings.bodyLimit,
    fetch: (request) => route(request, contracts, access, telemetry, events, catalog),
  });
  return server;
}

async function route(
  request: Request,
  contracts: ServerContracts,
  access: RequestAccess,
  telemetry: Telemetry,
  events: EventStreams,
  catalog: Catalog,
): Promise<Response> {
  try {
    checkOrigin(request);
    const requested = request.headers.get(ApiContract.header);
    const pathVersion = ApiContract.pattern.exec(new URL(request.url).pathname)?.[1];
    if (
      (requested !== null && requested !== ApiContract.version) ||
      (pathVersion !== undefined && pathVersion !== ApiContract.version)
    )
      throw new CatalogError(ErrorCode.apiVersion, ServerMessages.apiVersion);
    const asset = await publicAsset(request);
    if (asset) {
      asset.headers.set(ApiContract.header, ApiContract.version);
      return asset;
    }
    const session = await sessionResponse(request, access);
    if (session) {
      session.headers.set(ApiContract.header, ApiContract.version);
      return session;
    }
    const identity = await access.resolve(request);
    const response = await dispatch(
      request,
      contracts,
      identity,
      telemetry,
      events,
      catalog,
      access,
    );
    response.headers.set(ApiContract.header, ApiContract.version);
    saveProjectContext(request, identity, response);
    return response;
  } catch (error) {
    const response = failure(error);
    response.headers.set(ApiContract.header, ApiContract.version);
    return response;
  }
}

function checkOrigin(request: Request): void {
  if (!ServerSettings.localHosts.has(new URL(request.url).hostname)) {
    throw new CatalogError(ErrorCode.denied, ServerMessages.origin);
  }
  const origin = request.headers.get(ServerSettings.origin);
  if (origin !== null && origin !== new URL(request.url).origin) {
    throw new CatalogError(ErrorCode.denied, ServerMessages.origin);
  }
}

async function dispatch(
  request: Request,
  contracts: ServerContracts,
  identity: Identity,
  telemetry: Telemetry,
  events: EventStreams,
  catalog: Catalog,
  access: RequestAccess,
): Promise<Response> {
  const registry = contracts.registry;
  const path = new URL(request.url).pathname;
  if (path === Discovery.path && request.method === ServerSettings.get) {
    const operation = registry.find((entry) => entry.name === OperationName.capabilities);
    if (!operation) throw new Error(ErrorCode.missing);
    return Response.json(
      await invoke(
        { ...operation, input: DiscoveryQuerySchema },
        identity,
        Object.fromEntries(new URL(request.url).searchParams),
        telemetry,
      ),
    );
  }
  if (path === Lifecycle.aboutPath && request.method === ServerSettings.get) {
    const operation = registry.find((entry) => entry.name === OperationName.about);
    if (!operation) throw new Error(ErrorCode.missing);
    return Response.json(await invoke(operation, identity, {}, telemetry));
  }
  const asset = await dashboardAsset(request, registry, identity, telemetry);
  if (asset !== null) return asset;
  if (
    (path === DashboardSettings.root ||
      path === DashboardSettings.path ||
      path.startsWith(DashboardSettings.operationPrefix)) &&
    (request.method === ServerSettings.get || request.method === ServerSettings.post)
  )
    return dashboard(
      request,
      registry,
      identity,
      telemetry,
      (await catalog.settings.effective(identity)).dashboardPageSize,
    );
  if (path === ServerSettings.openapiPath && request.method === ServerSettings.get) {
    return new Response(contracts.openapi(), {
      headers: { [DashboardSettings.contentType]: ServerSettings.json },
    });
  }
  if (path === ServerSettings.mcpPath)
    return mcp(request, registry, identity, telemetry, () => access.check(request, identity));
  const operation = registry.find(
    (entry) =>
      ServerSettings.apiPrefix + entry.name === path || ApiContract.prefix + entry.name === path,
  );
  if (operation === undefined || request.method !== ServerSettings.post) {
    return Response.json({ error: ErrorCode.missing }, { status: ServerSettings.missing });
  }
  const input: unknown = await request.json();
  if (
    EventOperations.has(operation.name) &&
    request.headers.get(EventSettings.accept) === EventSettings.media
  )
    return events.open(request, operation, identity, telemetry, input, () =>
      access.check(request, identity),
    );
  return Response.json(
    await invoke(operation, identity, input, telemetry, parseTelemetryContext(request.headers)),
  );
}

async function dashboardAsset(
  request: Request,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<Response | null> {
  const path = new URL(request.url).pathname;
  if (path.startsWith(DashboardSettings.imagePrefix) && request.method === ServerSettings.get) {
    const read = registry.find((entry) => entry.name === OperationName.list);
    if (!read) throw new Error(ErrorCode.missing);
    await invoke(read, identity, { limit: 1 }, telemetry);
    return dashboardImage(path);
  }
  return null;
}

async function publicAsset(request: Request): Promise<Response | null> {
  const path = new URL(request.url).pathname;
  if (path === DashboardSettings.scriptPath && request.method === ServerSettings.get)
    return scriptResponse(request);
  if (path === DashboardSettings.stylePath && request.method === ServerSettings.get)
    return new Response(
      DashboardStyle +
        DashboardRichStyle +
        DashboardAuthoringStyle +
        DashboardLayoutStyle +
        DashboardEditorStyle +
        DashboardInteractionStyle +
        DashboardRunStyle +
        ProjectDashboardStyle,
      {
        headers: { [DashboardSettings.contentType]: DashboardSettings.css },
      },
    );
  return null;
}

async function mcp(
  request: Request,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  check: () => Promise<void>,
): Promise<Response> {
  if (request.method !== ServerSettings.post) {
    return new Response(null, {
      status: ServerSettings.methodDenied,
      headers: { [ServerSettings.allow]: ServerSettings.post },
    });
  }
  const server = new McpServer(
    { name: ServerSettings.name, version: ServerSettings.version },
    { instructions: ServerMessages.instructions },
  );
  for (const operation of registry) register(server, operation, identity, telemetry, check);
  const transport = new WebStandardStreamableHTTPServerTransport();
  await server.connect(transport);
  try {
    const response = await transport.handleRequest(request);
    return streamed(response, server, request.signal);
  } catch (error) {
    await server.close();
    throw error;
  }
}

function register(
  server: McpServer,
  operation: OperationDefinition,
  identity: Identity,
  telemetry: Telemetry,
  check: () => Promise<void>,
): void {
  server.registerTool(
    operation.toolName,
    {
      description: operation.description,
      inputSchema: operation.input,
      outputSchema: operation.output,
      annotations: { readOnlyHint: McpReadOnlyOperations.has(operation.name) },
    },
    async (input) => {
      try {
        await check();
        const result = await invoke(operation, identity, input, telemetry);
        return {
          content: [{ type: ServerSettings.text, text: JSON.stringify(result) }],
          structuredContent: result,
        };
      } catch (error) {
        const response = failure(error);
        return {
          isError: true,
          content: [{ type: ServerSettings.text, text: await response.text() }],
        };
      }
    },
  );
}

async function streamed(
  response: Response,
  server: McpServer,
  signal: AbortSignal,
): Promise<Response> {
  const reader = response.body?.getReader();
  if (reader === undefined) {
    await server.close();
    return response;
  }
  let closed = false;
  const close = async () => {
    signal.removeEventListener(EventSettings.abort, disconnected);
    if (closed) return;
    closed = true;
    await server.close();
  };
  const disconnected = () => {
    void reader
      .cancel()
      .finally(close)
      .catch(() => undefined);
  };
  signal.addEventListener(EventSettings.abort, disconnected, { once: true });
  if (signal.aborted) disconnected();
  const body = new ReadableStream({
    async pull(controller) {
      try {
        const next = await reader.read();
        if (next.done) {
          controller.close();
          await close();
          return;
        }
        controller.enqueue(next.value);
      } catch (error) {
        await close();
        controller.error(error);
      }
    },
    async cancel(reason) {
      try {
        await reader.cancel(reason);
      } finally {
        await close();
      }
    },
  });
  return new Response(body, { status: response.status, headers: response.headers });
}

function failure(error: unknown): Response {
  if (error instanceof CatalogError) {
    return Response.json(
      { error: error.code },
      {
        status: ErrorStatus[error.code],
        headers:
          error.retryAfterSeconds === undefined
            ? {}
            : { [SdkSettings.retryAfter]: String(error.retryAfterSeconds) },
      },
    );
  }
  if (error instanceof ZodError || error instanceof SyntaxError) {
    return Response.json({ error: ErrorCode.invalid }, { status: ServerSettings.invalid });
  }
  return Response.json({ error: ErrorCode.internal }, { status: ServerSettings.failure });
}

let browserScript: Uint8Array | undefined;
let uncompressedScript: Uint8Array | undefined;
async function scriptResponse(request: Request): Promise<Response> {
  browserScript ??= new Uint8Array(
    Buffer.from(await dashboardBrowserSource(), DashboardBuild.encoding),
  );
  const encoding = request.headers.get(DashboardSettings.acceptEncoding) ?? TextSymbol.Empty;
  const match = DashboardSettings.gzipPattern.exec(encoding);
  const compressed = match !== null && Number(match[1] ?? 1) > 0;
  if (!compressed) uncompressedScript ??= new Uint8Array(await promisify(gunzip)(browserScript));
  const bytes = compressed ? browserScript : uncompressedScript;
  const headers = new Headers({
    [DashboardSettings.contentType]: DashboardSettings.javascript,
    [DashboardSettings.vary]: DashboardSettings.acceptEncoding,
    [DashboardSettings.contentOptions]: DashboardSettings.noSniff,
    [DashboardSettings.cache]: DashboardSettings.noStore,
  });
  if (compressed) headers.set(DashboardSettings.contentEncoding, DashboardSettings.gzip);
  if (!bytes) throw new Error(ErrorCode.internal);
  return new Response(new Uint8Array(bytes), { headers });
}
