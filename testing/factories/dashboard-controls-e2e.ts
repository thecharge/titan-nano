import {
  AdapterDeliveryMode,
  AdapterOperations,
  AdapterProvider,
  AutomationActionKind,
  AutomationOperations,
  BoardEntryKind,
  CampaignOperations,
  CatalogKind,
  EmulationMode,
  ExecutorBackend,
  ExecutorOperations,
  FederationMode,
  FederationOperations,
  GraphVisibility,
  OperationName,
  OrgAccountKind,
  OrgOperations,
  ReliabilityOperations,
  ScheduleKind,
  SpaceOperations,
  SpecOperations,
} from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import {
  AdapterListOutputSchema,
  DeadLetterJobOutputSchema,
  FederationListResultSchema,
  ScheduleListResultSchema,
  SpecTraceResultSchema,
} from "@titan/types";
import { serverFixture } from "./server.ts";

async function postDashboard(base: URL, operation: string, fields: Record<string, string>) {
  const response = await fetch(new URL(`/dashboard/${operation}`, base), {
    method: "POST",
    headers: {
      origin: base.origin,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(fields).toString(),
    redirect: "manual",
  });
  return { status: response.status, location: response.headers.get("location") ?? "" };
}

async function getHtml(base: URL, path: string): Promise<string> {
  const response = await fetch(new URL(path, base));
  return response.text();
}

export async function runDashboardAutomationsJourney() {
  const fixture = await serverFixture();
  try {
    const base = fixture.server.url;
    const overviewHtml = await getHtml(base, "/dashboard?view=overview");
    const created = await postDashboard(base, AutomationOperations.create, {
      requestKey: "auto-ui-create-1",
      title: "Weekday email and harness automation",
      actionKind: AutomationActionKind.workflow,
      targetId: "workflow-email-triage",
      grants: "email.send, harness.run",
      purpose: "Trigger weekday morning triage with cron schedule and mocked email signal.",
    });
    const automationId = new URL(created.location, base).searchParams.get("id") ?? "";
    const activated = await postDashboard(base, AutomationOperations.activate, {
      requestKey: "auto-ui-activate-1",
      id: automationId,
      expectedRevision: "1",
      approveRevision: "1",
      enable: "true",
    });
    const cronSchedule = await postDashboard(base, AutomationOperations.scheduleCreate, {
      requestKey: "auto-ui-schedule-cron",
      automationId,
      title: "Weekday 09:00 UTC",
      kind: ScheduleKind.cron,
      expression: "0 9 * * 1-5",
      intervalSeconds: "",
      timeZone: "UTC",
    });
    const intervalSchedule = await postDashboard(base, AutomationOperations.scheduleCreate, {
      requestKey: "auto-ui-schedule-int",
      automationId,
      title: "Hourly cadence",
      kind: ScheduleKind.interval,
      expression: "",
      intervalSeconds: "3600",
      timeZone: "UTC",
    });
    const onceTime = new Date(Date.now() + 86_400_000).toISOString();
    const onceSchedule = await postDashboard(base, AutomationOperations.scheduleCreate, {
      requestKey: "auto-ui-schedule-once",
      automationId,
      title: "Release cutover once",
      kind: ScheduleKind.once,
      expression: onceTime,
      intervalSeconds: "",
      timeZone: "UTC",
    });
    const client = new TitanClient({ origin: base.origin });
    await client.call(OperationName.create, {
      requestKey: "auto-target-script",
      content: {
        kind: CatalogKind.script,
        schemaVersion: 1,
        title: "Nightly check script",
        instructions: "Run nightly check.",
        language: "typescript",
        code: 'console.log("ok")',
      },
    });
    const firstListHtml = await getHtml(base, "/dashboard?view=automations");
    for (let idx = 0; idx < 19; idx += 1) {
      await client.call(AutomationOperations.create, {
        requestKey: `auto-page-seed-${idx}`,
        title: `Paged automation ${idx}`,
        purpose: "Verify automation pagination link.",
        actionKind: AutomationActionKind.harness,
        targetId: `harness-job-${idx}`,
        grants: ["harness.run"],
      });
    }
    const pagedListHtml = await getHtml(base, "/dashboard?view=automations");
    const schedules = ScheduleListResultSchema.parse(
      await client.call(AutomationOperations.scheduleList, { automationId }),
    );
    const firstSchedule = schedules.result[0];
    const toggled = await postDashboard(base, AutomationOperations.scheduleControl, {
      requestKey: "auto-ui-schedule-toggle",
      id: firstSchedule?.id ?? "",
      automationId,
      expectedRevision: String(firstSchedule?.revision ?? 1),
      enabled: "true",
    });
    const secondSchedule = schedules.result[1];
    const enabledSecond = await postDashboard(base, AutomationOperations.scheduleControl, {
      requestKey: "auto-ui-schedule-toggle-2",
      id: secondSchedule?.id ?? "",
      automationId,
      expectedRevision: String(secondSchedule?.revision ?? 1),
      enabled: "true",
    });
    const refreshed = ScheduleListResultSchema.parse(
      await client.call(AutomationOperations.scheduleList, { automationId }),
    );
    const activeSecond = refreshed.result.find((entry) => entry.id === secondSchedule?.id);
    const admitted = await postDashboard(base, AutomationOperations.admitDue, {
      requestKey: "auto-ui-admit-1",
      scheduleId: activeSecond?.id ?? "",
      automationId,
      ownerGeneration: String(activeSecond?.ownerGeneration ?? 1),
    });
    const signalled = await postDashboard(base, AutomationOperations.signal, {
      automationId,
      source: "mocked-email",
      eventKey: "email-evt-001",
      payload: '{"from":"ops@example.local","subject":"Nightly check"}',
    });
    const harnessSignal = await postDashboard(base, AutomationOperations.signal, {
      automationId,
      source: "harness-job",
      eventKey: "harness-evt-001",
      payload: '{"job":"nightly-verify"}',
    });
    const emulated = await postDashboard(base, AutomationOperations.emulate, {
      automationId,
      mode: EmulationMode.emulate,
    });
    const detailHtml = await getHtml(base, `/dashboard?view=automations&id=${automationId}`);
    return {
      overviewHasDiagram: overviewHtml.includes("How Titan v2 works"),
      overviewHasVersionBadge: overviewHtml.includes("version-pill"),
      statuses: [
        created.status,
        activated.status,
        cronSchedule.status,
        intervalSchedule.status,
        onceSchedule.status,
        toggled.status,
        enabledSecond.status,
        admitted.status,
        signalled.status,
        harnessSignal.status,
        emulated.status,
      ],
      hasSchedulePreview:
        detailHtml.includes("Next: ") && detailHtml.includes("Release cutover once"),
      hasMockedEmailRun: detailHtml.includes("mocked-email") && detailHtml.includes("harness-job"),
      hasBackLink: detailHtml.includes("Back to automations"),
      hasNextPageLink:
        pagedListHtml.includes("&amp;after=") && firstListHtml.includes("Nightly check script"),
    };
  } finally {
    await fixture.close();
  }
}

async function runAdaptersAndExecutors(base: URL, client: TitanClient) {
  const adapterReg = await postDashboard(base, AdapterOperations.register, {
    requestKey: "ui-adapter-reg",
    provider: AdapterProvider.github,
    name: "Local GitHub Mock",
    instanceUrl: "http://127.0.0.1:9191",
    declaredVersion: "2025-11",
    deliveryMode: AdapterDeliveryMode.webhook,
    webhookSecret: "local-webhook-secret-1234",
    accessToken: "local-token-1234",
    scopes: "issues:read,issues:write",
  });
  const adapterList = AdapterListOutputSchema.parse(await client.call(AdapterOperations.list, {}));
  const conn = adapterList.result.connections[0];
  const adapterRevoke = await postDashboard(base, AdapterOperations.rotateToken, {
    requestKey: "ui-adapter-revoke",
    connectionId: conn?.id ?? "",
    expectedRevision: String(conn?.revision ?? 1),
    revoke: "true",
  });
  const execReg = await postDashboard(base, ExecutorOperations.register, {
    requestKey: "ui-exec-reg",
    name: "MacBook Codex Runner",
    backend: ExecutorBackend.codex,
    capabilities: "code.edit,tests.run",
    grants: "workspace.write",
  });
  return {
    statuses: [adapterReg.status, adapterRevoke.status, execReg.status],
    adaptersHtml: await getHtml(base, "/dashboard?view=adapters"),
    executorsHtml: await getHtml(base, "/dashboard?view=executors"),
  };
}

async function runRecoveryAndFederation(base: URL, client: TitanClient) {
  const dlqRecorded = DeadLetterJobOutputSchema.parse(
    await client.call(ReliabilityOperations.jobRecord, {
      requestKey: "ui-dlq-seed",
      effectKey: "email-dispatch-42",
      title: "Send release notification email",
      requiredGrants: ["email.send"],
      maxAttempts: 1,
      errorMessage: "Simulated SMTP timeout",
    }),
  );
  const dlqReplay = await postDashboard(base, ReliabilityOperations.jobReplay, {
    requestKey: "ui-dlq-replay",
    jobId: dlqRecorded.result.id,
    expectedRevision: String(dlqRecorded.result.revision),
    callerGrants: "email.send",
  });
  const orgCreated = await postDashboard(base, OrgOperations.onboard, {
    requestKey: "ui-org-onboard",
    name: "Titan Engineering",
    kind: OrgAccountKind.company,
    planKey: "team-standard",
    seatLimit: "12",
  });
  const fedCoord = await postDashboard(base, FederationOperations.join, {
    requestKey: "ui-fed-coord",
    orgId: "titan-org",
    name: "hosted-coordinator-1",
    mode: FederationMode.hosted,
    isCoordinator: "true",
  });
  const fedMember = await postDashboard(base, FederationOperations.join, {
    requestKey: "ui-fed-member",
    orgId: "titan-org",
    name: "mac-local-node",
    mode: FederationMode.local,
    isCoordinator: "false",
  });
  const fedList = FederationListResultSchema.parse(
    await client.call(FederationOperations.list, {}),
  );
  const fedSync = await postDashboard(base, FederationOperations.sync, {
    requestKey: "ui-fed-sync",
    nodeId: fedList.result.nodes[0]?.id ?? "",
    title: "Shared v2 qualification graph",
    visibility: GraphVisibility.shared,
    coordinatorTerm: "1",
  });
  return {
    statuses: [
      dlqReplay.status,
      orgCreated.status,
      fedCoord.status,
      fedMember.status,
      fedSync.status,
    ],
    reliabilityHtml: await getHtml(base, "/dashboard?view=reliability"),
    orgsHtml: await getHtml(base, "/dashboard?view=orgs"),
  };
}

export async function runDashboardOperationsAndFederationJourney() {
  const fixture = await serverFixture();
  try {
    const base = fixture.server.url;
    const client = new TitanClient({ origin: base.origin });
    const boardCreated = await postDashboard(base, SpaceOperations.boardCreate, {
      requestKey: "ui-board-create",
      title: "Multiplayer delivery board",
    });
    const boardId = new URL(boardCreated.location, base).searchParams.get("id") ?? "";
    const boardPosted = await postDashboard(base, SpaceOperations.boardUpdate, {
      requestKey: "ui-board-post",
      id: boardId,
      expectedRevision: "1",
      kind: BoardEntryKind.evidence,
      personaLabel: "Independent Reviewer",
      content: "Verified all 5 APIs and 3 external MCP servers chained cleanly.",
    });
    const boardHtml = await getHtml(base, `/dashboard?view=boards&id=${boardId}`);
    for (let idx = 0; idx < 19; idx += 1) {
      await client.call(SpaceOperations.boardCreate, {
        requestKey: `board-page-seed-${idx}`,
        title: `Paged board ${idx}`,
      });
    }
    const boardsPagedHtml = await getHtml(base, "/dashboard?view=boards");
    const part1 = await runAdaptersAndExecutors(base, client);
    const part2 = await runRecoveryAndFederation(base, client);
    return {
      statuses: [boardCreated.status, boardPosted.status, ...part1.statuses, ...part2.statuses],
      boardHasReviewer:
        boardHtml.includes("Independent Reviewer (owner)") &&
        boardsPagedHtml.includes("&amp;after="),
      adapterRevokedVisible:
        part1.adaptersHtml.includes("Local GitHub Mock") && part1.adaptersHtml.includes("revoked"),
      executorVisible: part1.executorsHtml.includes("MacBook Codex Runner"),
      dlqSucceededVisible:
        part2.reliabilityHtml.includes("Send release notification email") &&
        part2.reliabilityHtml.includes("succeeded"),
      orgVisible: part2.orgsHtml.includes("Titan Engineering"),
      federationNodesVisible:
        part2.orgsHtml.includes("hosted-coordinator-1") &&
        part2.orgsHtml.includes("mac-local-node"),
      federationGraphVisible: part2.orgsHtml.includes("Shared v2 qualification graph"),
      federationHasDatalist:
        part2.orgsHtml.includes("federation-org-options") &&
        part2.orgsHtml.includes("federation-node-options"),
    };
  } finally {
    await fixture.close();
  }
}

export async function runDashboardCampaignsSpecsAndAboutJourney() {
  const fixture = await serverFixture();
  try {
    const base = fixture.server.url;
    const client = new TitanClient({ origin: base.origin });
    const campaignCreated = await postDashboard(base, CampaignOperations.create, {
      requestKey: "ui-camp-create",
      title: "Delivery UX Campaign",
      repository: "titan-nano",
      goal: "Ship interactive campaign and spec workflows",
      acceptanceRules: "All forms work\nBack links work",
      budgetLimit: "100",
    });
    const campaignId = new URL(campaignCreated.location, base).searchParams.get("id") ?? "";
    const campaignApproved = await postDashboard(base, CampaignOperations.approve, {
      requestKey: "ui-camp-approve",
      id: campaignId,
      expectedRevision: "1",
    });
    const campaignPaused = await postDashboard(base, CampaignOperations.control, {
      requestKey: "ui-camp-pause",
      id: campaignId,
      expectedRevision: "2",
      action: "pause",
    });
    const campaignHtml = await getHtml(base, `/dashboard?view=campaigns&id=${campaignId}`);
    const specCreated = await postDashboard(base, SpecOperations.create, {
      requestKey: "ui-spec-create",
      title: "Interactive Dashboard Spec",
      summary: "Prove native specs and backlog dispatch from dashboard UI",
      acceptanceCriteria: "Approve spec\nDispatch and complete backlog",
    });
    const specId = new URL(specCreated.location, base).searchParams.get("id") ?? "";
    const specApproved = await postDashboard(base, SpecOperations.transition, {
      requestKey: "ui-spec-approve",
      id: specId,
      expectedRevision: "1",
      action: "approve",
    });
    const backlogAdded = await postDashboard(base, SpecOperations.backlogCreate, {
      requestKey: "ui-spec-backlog-add",
      specId,
      title: "Build interactive workflow studio",
      rank: "1",
      rationale: "Deliver Slice 1",
    });
    const trace = SpecTraceResultSchema.parse(
      await client.call(SpecOperations.trace, { id: specId }),
    );
    const backlogItem = trace.result.backlog[0];
    const backlogDispatched = await postDashboard(base, SpecOperations.backlogDispatch, {
      requestKey: "ui-spec-backlog-dispatch",
      specId,
      id: backlogItem?.id ?? "",
      expectedRevision: String(backlogItem?.revision ?? 1),
      complete: "false",
    });
    const backlogCompleted = await postDashboard(base, SpecOperations.backlogDispatch, {
      requestKey: "ui-spec-backlog-complete",
      specId,
      id: backlogItem?.id ?? "",
      expectedRevision: String((backlogItem?.revision ?? 1) + 1),
      complete: "true",
    });
    const specHtml = await getHtml(base, `/dashboard?view=specs&id=${specId}`);
    const aboutHtml = await getHtml(base, "/dashboard?view=about");
    return {
      statuses: [
        campaignCreated.status,
        campaignApproved.status,
        campaignPaused.status,
        specCreated.status,
        specApproved.status,
        backlogAdded.status,
        backlogDispatched.status,
        backlogCompleted.status,
      ],
      campaignPausedVisible:
        campaignHtml.includes("Back to campaigns") && campaignHtml.includes("paused"),
      specBacklogCompletedVisible:
        specHtml.includes("Back to specifications") &&
        specHtml.includes("Build interactive workflow studio") &&
        specHtml.includes("done"),
      aboutHasLiveTelemetry:
        aboutHtml.includes("Live server telemetry") && aboutHtml.includes("Registered operations"),
    };
  } finally {
    await fixture.close();
  }
}
