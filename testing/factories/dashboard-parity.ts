import {
  AutomationOperations,
  CampaignOperations,
  Component,
  ComponentRuntimeOperations,
  IngestionOperations,
  OperationName,
  SpaceOperations,
  SpecOperations,
  SteeringOperations,
} from "@titan/constants";
import {
  AutomationListResultSchema,
  ComponentDiscoverResultSchema,
  SpecListResultSchema,
} from "@titan/types";
import { codeOf, postForm, usingDelivery } from "./workspace-delivery.ts";

export async function dashboardScopedViewsAndLifecycleControlsJourney() {
  return usingDelivery(async (fixture) => {
    const campaignPost = await postForm(fixture.server.url, CampaignOperations.create, {
      requestKey: crypto.randomUUID(),
      title: "Human Dashboard Campaign",
      repository: "local/titan-v2",
      goal: "Verify working non-decorative dashboard controls.",
      acceptanceRules: "All forms persist to PostgreSQL",
      budgetLimit: "100",
    });
    const specPost = await postForm(fixture.server.url, SpecOperations.create, {
      requestKey: crypto.randomUUID(),
      title: "Human Dashboard Spec",
      summary: "Created through dashboard HTML form and read through MCP and SDK.",
      acceptanceCriteria: "Dashboard and MCP agree",
    });
    const boardPost = await postForm(fixture.server.url, SpaceOperations.boardCreate, {
      requestKey: crypto.randomUUID(),
      title: "Human Dashboard Board",
    });
    const steeringPost = await postForm(fixture.server.url, SteeringOperations.open, {
      requestKey: crypto.randomUUID(),
      title: "Human Dashboard Steering",
      objective: "Steer work live from the dashboard.",
      planSteps: "Inspect\nSteer\nVerify",
    });
    const autoPost = await postForm(fixture.server.url, AutomationOperations.create, {
      requestKey: crypto.randomUUID(),
      title: "Human Dashboard Automation",
      purpose: "Verify automation creation form.",
      targetId: "script-daily-check",
    });

    const foreignOriginPost = await fetch(
      new URL(`/dashboard/${SpecOperations.create}`, fixture.server.url),
      {
        method: "POST",
        headers: {
          origin: "https://evil.example",
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          requestKey: crypto.randomUUID(),
          title: "Forged",
          summary: "Should fail",
          acceptanceCriteria: "Denied",
        }),
      },
    );

    const foreignCampaignRes = await fetch(
      new URL(`/dashboard?view=campaigns&id=${crypto.randomUUID()}`, fixture.server.url),
    );
    const foreignBoardRes = await fetch(
      new URL(`/dashboard?view=boards&id=${crypto.randomUUID()}`, fixture.server.url),
    );

    const unverifiedIngestion = (
      await fixture.sdk.call(IngestionOperations.submit, {
        requestKey: crypto.randomUUID(),
        claim: "Unverified candidate claim waiting for proof.",
        extractorVersion: "v1",
        sources: [
          {
            id: crypto.randomUUID(),
            origin: "doc://notes/1",
            sourceDigest: "a".repeat(64),
            excerpt: "Excerpt without evaluation.",
          },
        ],
      })
    ).result;
    const ingestionHtml = await (
      await fetch(
        new URL(`/dashboard?view=ingestion&id=${unverifiedIngestion.id}`, fixture.server.url),
      )
    ).text();

    const specsViaSdk = (await fixture.sdk.call(SpecOperations.list, {})).result;
    const mcpSpecsReply = await fixture.client.callTool({
      name: "specs_list",
      arguments: {},
    });
    const specsViaMcp = SpecListResultSchema.parse(mcpSpecsReply.structuredContent).result;
    const mcpAutosReply = await fixture.client.callTool({
      name: "automations_list",
      arguments: {},
    });
    const autosViaMcp = AutomationListResultSchema.parse(mcpAutosReply.structuredContent).result;

    const steeringHtml = await (
      await fetch(new URL("/dashboard?view=steering", fixture.server.url))
    ).text();
    const campaignsHtml = await (
      await fetch(new URL("/dashboard?view=campaigns", fixture.server.url))
    ).text();

    const staleSpecCode = await codeOf(
      fixture.sdk.call(SpecOperations.update, {
        requestKey: crypto.randomUUID(),
        id: specsViaSdk[0]?.id ?? crypto.randomUUID(),
        expectedRevision: 99,
        title: "Stale Edit",
        summary: "Must be rejected",
        acceptanceCriteria: ["None"],
      }),
    );

    return {
      allFormsRedirected: [
        campaignPost.status,
        specPost.status,
        boardPost.status,
        steeringPost.status,
        autoPost.status,
      ].every((status) => status === 303),
      foreignOriginStatus: foreignOriginPost.status,
      foreignCampaignStatus: foreignCampaignRes.status,
      foreignBoardStatus: foreignBoardRes.status,
      ingestionHonestNotAccepted:
        ingestionHtml.includes("Unverified candidate claim") &&
        !ingestionHtml.includes("tag-accepted"),
      mcpAndSdkSpecsMatch:
        specsViaSdk.some((s) => s.title === "Human Dashboard Spec") &&
        specsViaMcp.some((s) => s.title === "Human Dashboard Spec"),
      mcpSeesDashboardAutomation: autosViaMcp.some((a) => a.title === "Human Dashboard Automation"),
      dashboardShowsSteeringAndCampaign:
        steeringHtml.includes("Human Dashboard Steering") &&
        campaignsHtml.includes("Human Dashboard Campaign"),
      staleSpecCode,
    };
  });
}

export async function componentParityAcrossAllInterfacesJourney() {
  return usingDelivery(async (fixture) => {
    const component = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: Component.kind,
          schemaVersion: 1,
          title: "Parity Status Component",
          instructions: "Inspect health across dashboard, MCP, API, and SDK.",
          connection: {
            type: Component.api,
            endpoint: "http://127.0.0.1:1/health",
            command: "",
            args: [],
            language: "",
            code: "",
            timeoutMs: 3000,
            concurrency: 2,
          },
          settings: [{ key: "timeout", value: "5000", secretRef: null }],
          routes: [{ key: "status_check", target: "/status", description: "Read status" }],
        },
      })
    ).result;
    const sdkDiscovered = (
      await fixture.sdk.call(ComponentRuntimeOperations.discover, {
        componentId: component.id,
        revision: component.revision,
      })
    ).result;
    const mcpReply = await fixture.client.callTool({
      name: "components_discover",
      arguments: { componentId: component.id, revision: component.revision },
    });
    const mcpDiscovered = ComponentDiscoverResultSchema.parse(mcpReply.structuredContent).result;
    const dashboardRes = await fetch(
      new URL(`/dashboard?kind=component&id=${component.id}`, fixture.server.url),
    );
    const dashboardHtml = await dashboardRes.text();
    const apiRes = await fetch(
      new URL(`/api/v1/${ComponentRuntimeOperations.discover}`, fixture.server.url),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ componentId: component.id, revision: component.revision }),
      },
    );
    return {
      apiStatus: apiRes.status,
      dashboardStatus: dashboardRes.status,
      dashboardShowsComponent: dashboardHtml.includes("Parity Status Component"),
      sdkAndMcpRoutesAgree:
        sdkDiscovered.routes[0]?.key === "status_check" &&
        mcpDiscovered.routes[0]?.key === "status_check",
    };
  });
}
