import { createHash, createHmac } from "node:crypto";
import {
  AdapterDeliveryMode,
  AdapterOperations,
  AdapterProvider,
  ExecutorBackend,
  ExecutorOperations,
  ExecutorStatus,
  OperationName,
  OrgAccountKind,
  OrgLifecycleAction,
  OrgOperations,
  ReliabilityOperations,
  SpecOperations,
} from "@titan/constants";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function signHmac(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export async function agentSchemaDiscoveryAndDashboardViewsJourney() {
  return usingDelivery(async (fixture) => {
    const overview = (await fixture.sdk.call(OperationName.capabilitiesDescribe, {})).result;
    const backlogContract = (
      await fixture.sdk.call(OperationName.capabilitiesDescribe, {
        operation: SpecOperations.backlogDispatch,
      })
    ).result;
    const aboutContract = (
      await fixture.sdk.call(OperationName.capabilitiesDescribe, {
        operation: OperationName.about,
      })
    ).result;
    const boardContracts = (
      await fixture.sdk.call(OperationName.capabilitiesDescribe, {
        domain: "boards",
      })
    ).result;
    const unknownOpCode = await codeOf(
      fixture.sdk.call(OperationName.capabilitiesDescribe, {
        operation: "nonexistent.operation",
      }),
    );

    const emptyExecutorsHtml = await (
      await fetch(new URL("/dashboard?view=executors", fixture.server.url))
    ).text();
    const emptyReliabilityHtml = await (
      await fetch(new URL("/dashboard?view=reliability", fixture.server.url))
    ).text();
    const emptyAdaptersHtml = await (
      await fetch(new URL("/dashboard?view=adapters", fixture.server.url))
    ).text();
    const emptyOrgsHtml = await (
      await fetch(new URL("/dashboard?view=orgs", fixture.server.url))
    ).text();

    const codex = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: crypto.randomUUID(),
        name: "Codex Local Harness",
        backend: ExecutorBackend.codex,
        status: ExecutorStatus.online,
        capabilities: ["typescript"],
        grants: ["repo:write"],
      })
    ).result;
    await fixture.sdk.call(ExecutorOperations.register, {
      requestKey: crypto.randomUUID(),
      name: "Claude Standby Harness",
      backend: ExecutorBackend.claude,
      status: ExecutorStatus.offline,
      capabilities: ["review"],
      grants: [],
    });
    const dep = sha256("dep-v1");
    const job1 = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "Ship Wave 4 Views",
        fileClaims: ["packages/server/src/dashboard-operations.ts"],
        dependencyDigest: dep,
      })
    ).result;
    const claimed1 = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        jobId: job1.id,
        expectedRevision: job1.revision,
        nowMs: 1000,
      })
    ).result;
    await fixture.sdk.call(ExecutorOperations.complete, {
      requestKey: crypto.randomUUID(),
      jobId: claimed1.id,
      expectedRevision: claimed1.revision,
      leaseToken: claimed1.leaseToken ?? crypto.randomUUID(),
      candidateDigest: sha256("candidate-1"),
      currentDependencyDigest: dep,
      commandEvidence: ["bun test => pass"],
      nowMs: 2000,
    });
    const job2 = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "Invalidated Review Job",
        dependencyDigest: dep,
      })
    ).result;
    const claimed2 = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        jobId: job2.id,
        expectedRevision: job2.revision,
        nowMs: 3000,
      })
    ).result;
    await fixture.sdk.call(ExecutorOperations.complete, {
      requestKey: crypto.randomUUID(),
      jobId: claimed2.id,
      expectedRevision: claimed2.revision,
      leaseToken: claimed2.leaseToken ?? crypto.randomUUID(),
      candidateDigest: sha256("candidate-2"),
      currentDependencyDigest: sha256("dep-v2"),
      nowMs: 4000,
    });
    await fixture.sdk.call(ExecutorOperations.enqueue, {
      requestKey: crypto.randomUUID(),
      title: "Queued Followup Job",
      dependencyDigest: dep,
    });

    await fixture.sdk.call(ReliabilityOperations.jobRecord, {
      requestKey: crypto.randomUUID(),
      effectKey: "effect-dead-1",
      title: "Exhausted Webhook Sync",
      maxAttempts: 1,
      errorMessage: "upstream 503",
    });
    const retrying = (
      await fixture.sdk.call(ReliabilityOperations.jobRecord, {
        requestKey: crypto.randomUUID(),
        effectKey: "effect-retry-2",
        title: "Retrying Index Update",
        maxAttempts: 3,
        errorMessage: "transient timeout",
      })
    ).result;
    const recovered = (
      await fixture.sdk.call(ReliabilityOperations.jobRecord, {
        requestKey: crypto.randomUUID(),
        effectKey: "effect-ok-3",
        title: "Recovered Export Job",
        maxAttempts: 2,
        errorMessage: "initial error",
      })
    ).result;
    await fixture.sdk.call(ReliabilityOperations.jobReplay, {
      requestKey: crypto.randomUUID(),
      jobId: recovered.id,
      expectedRevision: recovered.revision,
      succeed: true,
    });

    const gh = (
      await fixture.sdk.call(AdapterOperations.register, {
        requestKey: crypto.randomUUID(),
        provider: AdapterProvider.github,
        name: "GitHub Primary",
        instanceUrl: "http://127.0.0.1:9100/github",
        declaredVersion: "app-v1",
        deliveryMode: AdapterDeliveryMode.webhook,
        webhookSecret: "gh-secret-99999",
        accessToken: "token-visible-never",
        tokenExpiresAt: Date.now() + 600000,
        scopes: ["issues:read"],
      })
    ).result;
    await fixture.sdk.call(AdapterOperations.webhookIngest, {
      requestKey: crypto.randomUUID(),
      connectionId: gh.id,
      deliveryId: "delivery-wave4-1",
      instanceUrl: "http://127.0.0.1:9100/github",
      externalActor: "maintainer",
      threadKey: "repo#108",
      rawPayload: '{"issue":108}',
      signatureHex: signHmac("gh-secret-99999", '{"issue":108}'),
    });
    const gl = (
      await fixture.sdk.call(AdapterOperations.register, {
        requestKey: crypto.randomUUID(),
        provider: AdapterProvider.gitlab,
        name: "GitLab Revoked",
        instanceUrl: "http://127.0.0.1:9100/gitlab",
        declaredVersion: "17.5",
        webhookSecret: "gl-secret-99999",
        accessToken: "token-secret-never",
        tokenExpiresAt: Date.now() + 600000,
        scopes: ["api:read"],
      })
    ).result;
    await fixture.sdk.call(AdapterOperations.rotateToken, {
      requestKey: crypto.randomUUID(),
      connectionId: gl.id,
      expectedRevision: gl.revision,
      revoked: true,
    });

    await fixture.sdk.call(OrgOperations.catalogSave, {
      requestKey: crypto.randomUUID(),
      productName: "Titan v2 Suite",
      services: [{ key: "core", privateOnly: false, dependsOn: [] }],
      plans: [
        {
          key: "free",
          publiclyListed: true,
          includedServices: ["core"],
          features: ["mcp"],
          monthlyBudget: 100,
        },
      ],
    });
    await fixture.sdk.call(OrgOperations.onboard, {
      requestKey: crypto.randomUUID(),
      name: "Multiplayer Team",
      kind: OrgAccountKind.company,
      ownerMemberId: crypto.randomUUID(),
      planKey: "free",
    });
    const holdOrg = (
      await fixture.sdk.call(OrgOperations.onboard, {
        requestKey: crypto.randomUUID(),
        name: "Compliance Hold Org",
        kind: OrgAccountKind.company,
        ownerMemberId: crypto.randomUUID(),
        planKey: "free",
      })
    ).result;
    await fixture.sdk.call(OrgOperations.lifecycle, {
      requestKey: crypto.randomUUID(),
      orgId: holdOrg.id,
      expectedRevision: holdOrg.revision,
      action: OrgLifecycleAction.placeHold,
    });

    const orgList = (await fixture.sdk.call(OrgOperations.list, { limit: 20 })).result;
    const executorsHtml = await (
      await fetch(new URL("/dashboard?view=executors", fixture.server.url))
    ).text();
    const reliabilityHtml = await (
      await fetch(new URL("/dashboard?view=reliability", fixture.server.url))
    ).text();
    const adaptersHtml = await (
      await fetch(new URL("/dashboard?view=adapters", fixture.server.url))
    ).text();
    const orgsHtml = await (
      await fetch(new URL("/dashboard?view=orgs", fixture.server.url))
    ).text();

    return {
      totalOperations: overview.totalOperations,
      domainCount: overview.domains.length,
      overviewContractsCount: overview.contracts.length,
      backlogRequiredFields: backlogContract.contracts[0]?.requiredFields ?? [],
      aboutRequiredCount: aboutContract.contracts[0]?.requiredFields.length ?? -1,
      boardContractCount: boardContracts.contracts.length,
      unknownOpCode,
      emptyExecutorsHasNotice: emptyExecutorsHtml.includes("No connected executors yet."),
      emptyReliabilityHasNotice: emptyReliabilityHtml.includes("No failed or dead-letter jobs"),
      emptyAdaptersHasNotice: emptyAdaptersHtml.includes("No provider adapters registered yet."),
      emptyOrgsHasNotice: emptyOrgsHtml.includes("No organizations onboarded yet."),
      executorsHtmlShowsBoth:
        executorsHtml.includes("Codex Local Harness") &&
        executorsHtml.includes("Claude Standby Harness") &&
        executorsHtml.includes("Ship Wave 4 Views") &&
        executorsHtml.includes("Invalidated Review Job") &&
        executorsHtml.includes("Queued Followup Job"),
      reliabilityHtmlShowsAll:
        reliabilityHtml.includes("Exhausted Webhook Sync") &&
        reliabilityHtml.includes(retrying.effectKey) &&
        reliabilityHtml.includes("Recovered Export Job"),
      adaptersHtmlShowsAndRedacts:
        adaptersHtml.includes("GitHub Primary") &&
        adaptersHtml.includes("GitLab Revoked") &&
        adaptersHtml.includes("repo#108") &&
        !adaptersHtml.includes("token-visible-never") &&
        !adaptersHtml.includes("gh-secret-99999"),
      orgsHtmlShowsAll:
        orgsHtml.includes("Multiplayer Team") &&
        orgsHtml.includes("Compliance Hold Org") &&
        orgsHtml.includes("Titan v2 Suite"),
      orgListCount: orgList.accounts.length,
    };
  });
}
