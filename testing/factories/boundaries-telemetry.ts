import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { OperationName } from "@titan/constants";
import { parseTelemetryContext } from "@titan/telemetry";
import { workspaceRoot } from "./commands.ts";
import { usingDelivery } from "./workspace-delivery.ts";

export async function telemetryContextAndLifecycleCoverageJourney() {
  return usingDelivery(async (fixture) => {
    const traceId = "4bf92f3577b34da6a3ce929d0e0e4736";
    const spanId = "00f067aa0ba902b7";
    const headers = new Headers({
      traceparent: `00-${traceId}-${spanId}-01`,
      baggage:
        "correlation=retry-42,authorization=Bearer-evil,role=owner,secret_token=leak,malformed,=empty,extra=ignored",
    });
    const parsed = parseTelemetryContext(headers);
    const emptyParsed = parseTelemetryContext(new Headers());
    const invalidParsed = parseTelemetryContext(new Headers({ traceparent: "not-a-trace" }));

    const apiResponse = await fetch(new URL(`/api/v1/${OperationName.list}`, fixture.server.url), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        traceparent: `00-${traceId}-${spanId}-01`,
        baggage: "correlation=retry-42,authorization=Bearer-evil,role=owner,secret_token=leak",
      },
      body: JSON.stringify({}),
    });
    await fixture.sdk.call(OperationName.about, {});
    await fixture.telemetry.flush();

    const rows = (await fixture.sdk.call(OperationName.telemetryRead, { limit: 20 })).result;
    const rawPayloads = await fixture.database.unsafe(
      "SELECT payload FROM titan_telemetry WHERE workspace_id=$1 ORDER BY sequence DESC LIMIT 20",
      [fixture.identity.workspaceId],
    );
    const serialized = JSON.stringify(rawPayloads);
    const signals = new Set(rows.map((row) => row.signal));
    return {
      apiStatus: apiResponse.status,
      parsedTraceId: parsed.traceId,
      parsedParentSpanId: parsed.parentSpanId,
      parsedCorrelationId: parsed.correlationId,
      rejectedSensitiveKeys: parsed.rejectedSensitiveKeys,
      emptyTraceNull: emptyParsed.traceId === null && emptyParsed.rejectedSensitiveKeys === 0,
      invalidTraceNull: invalidParsed.traceId === null,
      signalsComplete: signals.has("trace") && signals.has("log") && signals.has("metric"),
      propagatedTraceSaved: serialized.includes(traceId) && serialized.includes("retry-42"),
      sensitiveBaggageExcluded:
        !serialized.includes("Bearer-evil") && !serialized.includes("secret_token"),
    };
  });
}

export async function stackOwnershipAndSingleServiceBoundaryJourney() {
  const dockerfile = await readFile(join(workspaceRoot, "Dockerfile"), "utf8");
  const containerScript = await readFile(
    join(workspaceRoot, "tooling/scripts/container.ts"),
    "utf8",
  );
  const packageJsonText = await readFile(join(workspaceRoot, "package.json"), "utf8");
  const helmDir = join(workspaceRoot, "charts/titan/templates");
  const helmFiles = await readdir(helmDir);
  let helmText = "";
  for (const name of helmFiles) {
    helmText += await readFile(join(helmDir, name), "utf8");
  }
  const appEntries = await readdir(join(workspaceRoot, "apps"));
  const pkgEntries = await readdir(join(workspaceRoot, "packages"));
  const combinedInfra = `${dockerfile}\n${containerScript}\n${helmText}`.toLowerCase();
  const forbiddenServices = ["redis", "rabbitmq", "kafka", "celery", "memcached", "sqlite"];
  const requiredScripts = [
    '"typecheck":',
    '"lint":',
    '"check:specs":',
    '"check:quality":',
    '"check:boundaries":',
    '"check:structure":',
    '"check:licenses":',
    '"check:formal":',
  ];
  return {
    dockerfileNonRootBun: dockerfile.includes("USER bun") && dockerfile.includes("oven/bun"),
    noPrivilegedOrDockerSocket:
      !combinedInfra.includes("--privileged") && !combinedInfra.includes("/var/run/docker.sock"),
    singleServerAndPostgresOnly:
      helmText.includes("postgres") &&
      !forbiddenServices.some((service) => combinedInfra.includes(service)),
    allRequiredGatesPresent: requiredScripts.every((name) => packageJsonText.includes(name)),
    typescriptWorkspacesPresent: appEntries.length >= 1 && pkgEntries.length >= 8,
  };
}
