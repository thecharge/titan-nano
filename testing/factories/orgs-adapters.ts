import { createHmac } from "node:crypto";
import {
  AdapterDeliveryMode,
  AdapterOperations,
  AdapterProvider,
  OrgAccountKind,
  OrgBillingMode,
  OrgLifecycleAction,
  OrgMemberAction,
  OrgMemberRole,
  OrgOperations,
} from "@titan/constants";
import type { TitanClient } from "@titan/sdk";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function signHmac(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function startMockProviders() {
  const requests: string[] = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const provider = request.headers.get("x-titan-adapter-provider") ?? "";
      const action = request.headers.get("x-titan-adapter-action") ?? "";
      const body = await request.text();
      requests.push(`${provider}:${action}`);
      if (action === "rate_limit_action") return new Response("rate-limited", { status: 429 });
      if (action === "forbidden_transition") return new Response("conflict", { status: 409 });
      if (action === "denied_remote_scope") return new Response("forbidden", { status: 403 });
      return new Response(JSON.stringify({ ok: true, provider, action, body }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    },
  });
  return { server, requests };
}

async function verifyCatalogAndGuards(sdk: TitanClient, ownerA: string, itemPurge: string) {
  const unknownDepCode = await codeOf(
    sdk.call(OrgOperations.catalogSave, {
      requestKey: crypto.randomUUID(),
      productName: "Titan Cloud",
      services: [{ key: "core", privateOnly: false, dependsOn: ["missing-svc"] }],
      plans: [
        {
          key: "free",
          publiclyListed: true,
          includedServices: ["core"],
          features: ["base"],
          monthlyBudget: 100,
        },
      ],
    }),
  );
  const cycleCode = await codeOf(
    sdk.call(OrgOperations.catalogSave, {
      requestKey: crypto.randomUUID(),
      productName: "Titan Cloud",
      services: [
        { key: "svc-a", privateOnly: false, dependsOn: ["svc-b"] },
        { key: "svc-b", privateOnly: false, dependsOn: ["svc-a"] },
      ],
      plans: [
        {
          key: "free",
          publiclyListed: true,
          includedServices: ["svc-a"],
          features: ["base"],
          monthlyBudget: 100,
        },
      ],
    }),
  );
  const unknownPlanSvcCode = await codeOf(
    sdk.call(OrgOperations.catalogSave, {
      requestKey: crypto.randomUUID(),
      productName: "Titan Cloud",
      services: [{ key: "core", privateOnly: false, dependsOn: [] }],
      plans: [
        {
          key: "free",
          publiclyListed: true,
          includedServices: ["ghost"],
          features: ["base"],
          monthlyBudget: 100,
        },
      ],
    }),
  );
  const privateExposureCode = await codeOf(
    sdk.call(OrgOperations.catalogSave, {
      requestKey: crypto.randomUUID(),
      productName: "Titan Cloud",
      services: [
        { key: "core", privateOnly: false, dependsOn: [] },
        { key: "internal-ops", privateOnly: true, dependsOn: ["core"] },
      ],
      plans: [
        {
          key: "public-starter",
          publiclyListed: true,
          includedServices: ["core", "internal-ops"],
          features: ["base"],
          monthlyBudget: 100,
        },
      ],
    }),
  );
  const catKey = crypto.randomUUID();
  const catPayload = {
    requestKey: catKey,
    productName: "Titan v2 Reference",
    services: [
      { key: "core", privateOnly: false, dependsOn: [] },
      { key: "swarm", privateOnly: false, dependsOn: ["core"] },
      { key: "internal-ops", privateOnly: true, dependsOn: ["core"] },
    ],
    plans: [
      {
        key: "free",
        publiclyListed: true,
        includedServices: ["core", "swarm"],
        features: ["mcp", "dashboard"],
        monthlyBudget: 100,
      },
      {
        key: "enterprise-private",
        publiclyListed: false,
        includedServices: ["core", "swarm", "internal-ops"],
        features: ["mcp", "dashboard", "hold"],
        monthlyBudget: 500,
      },
    ],
  };
  const catalog = (await sdk.call(OrgOperations.catalogSave, catPayload)).result;
  const catalogReplay = (await sdk.call(OrgOperations.catalogSave, catPayload)).result;
  const soloOrg = (
    await sdk.call(OrgOperations.onboard, {
      requestKey: crypto.randomUUID(),
      name: "Solo Personal Org",
      kind: OrgAccountKind.personal,
      ownerMemberId: ownerA,
      seatLimit: 1,
      planKey: "free",
      budgetLimit: 10,
    })
  ).result;
  const lastOwnerCode = await codeOf(
    sdk.call(OrgOperations.memberAction, {
      requestKey: crypto.randomUUID(),
      orgId: soloOrg.id,
      expectedRevision: soloOrg.revision,
      action: OrgMemberAction.remove,
      memberId: ownerA,
    }),
  );
  const holdOrg = (
    await sdk.call(OrgOperations.onboard, {
      requestKey: crypto.randomUUID(),
      name: "Held Compliance Org",
      kind: OrgAccountKind.company,
      ownerMemberId: ownerA,
      seatLimit: 2,
      planKey: "free",
      initialItemIds: [itemPurge],
    })
  ).result;
  const heldOrg = (
    await sdk.call(OrgOperations.lifecycle, {
      requestKey: crypto.randomUUID(),
      orgId: holdOrg.id,
      expectedRevision: holdOrg.revision,
      action: OrgLifecycleAction.placeHold,
    })
  ).result.account;
  const purgeUnderHoldCode = await codeOf(
    sdk.call(OrgOperations.lifecycle, {
      requestKey: crypto.randomUUID(),
      orgId: heldOrg.id,
      expectedRevision: heldOrg.revision,
      action: OrgLifecycleAction.purgeItem,
      itemIds: [itemPurge],
    }),
  );
  return {
    unknownDepCode,
    cycleCode,
    unknownPlanSvcCode,
    privateExposureCode,
    catalogReplayMatches: catalogReplay.revision === catalog.revision,
    lastOwnerCode,
    purgeUnderHoldCode,
  };
}

export async function organizationsOnboardingBillingLifecycleJourney() {
  return usingDelivery(async (fixture) => {
    const ownerA = crypto.randomUUID();
    const memberB = crypto.randomUUID();
    const memberC = crypto.randomUUID();
    const memberD = crypto.randomUUID();
    const itemKeep = crypto.randomUUID();
    const itemPurge = crypto.randomUUID();
    const itemRestoreFresh = crypto.randomUUID();
    const guards = await verifyCatalogAndGuards(fixture.sdk, ownerA, itemPurge);

    const onboardKey = crypto.randomUUID();
    const company = (
      await fixture.sdk.call(OrgOperations.onboard, {
        requestKey: onboardKey,
        name: "Acme Engineering",
        kind: OrgAccountKind.company,
        ownerMemberId: ownerA,
        seatLimit: 3,
        billingMode: OrgBillingMode.free,
        planKey: "free",
        budgetLimit: 50,
        initialItemIds: [itemKeep, itemPurge],
      })
    ).result;
    const companyReplay = (
      await fixture.sdk.call(OrgOperations.onboard, {
        requestKey: onboardKey,
        name: "Acme Engineering",
        kind: OrgAccountKind.company,
        ownerMemberId: ownerA,
        seatLimit: 3,
        billingMode: OrgBillingMode.free,
        planKey: "free",
        budgetLimit: 50,
        initialItemIds: [itemKeep, itemPurge],
      })
    ).result;

    const invKey = crypto.randomUUID();
    const invited = (
      await fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: invKey,
        orgId: company.id,
        expectedRevision: company.revision,
        action: OrgMemberAction.invite,
        memberId: memberB,
      })
    ).result;
    const invitedReplay = (
      await fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: invKey,
        orgId: company.id,
        expectedRevision: company.revision,
        action: OrgMemberAction.invite,
        memberId: memberB,
      })
    ).result;
    const duplicateInvite = (
      await fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: invited.revision,
        action: OrgMemberAction.invite,
        memberId: memberB,
      })
    ).result;
    const invitedD = (
      await fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: duplicateInvite.revision,
        action: OrgMemberAction.invite,
        memberId: memberD,
      })
    ).result;
    const seatFullCode = await codeOf(
      fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: invitedD.revision,
        action: OrgMemberAction.invite,
        memberId: memberC,
      }),
    );
    const missingMemberCode = await codeOf(
      fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: invitedD.revision,
        action: OrgMemberAction.enroll,
        memberId: memberC,
      }),
    );
    const enrolled = (
      await fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: invitedD.revision,
        action: OrgMemberAction.enroll,
        memberId: memberB,
      })
    ).result;
    const delegated = (
      await fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: enrolled.revision,
        action: OrgMemberAction.delegate,
        memberId: memberB,
        delegatedBy: ownerA,
      })
    ).result;
    const targetWs = crypto.randomUUID();
    const switched = (
      await fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: delegated.revision,
        action: OrgMemberAction.switchWorkspace,
        memberId: memberB,
        targetWorkspaceId: targetWs,
      })
    ).result;
    const transferred = (
      await fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: switched.revision,
        action: OrgMemberAction.transferOwner,
        memberId: memberB,
      })
    ).result;
    const removedOldOwner = (
      await fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: transferred.revision,
        action: OrgMemberAction.remove,
        memberId: ownerA,
      })
    ).result;

    const billKey = crypto.randomUUID();
    const billed = (
      await fixture.sdk.call(OrgOperations.billingApply, {
        requestKey: billKey,
        orgId: company.id,
        expectedRevision: removedOldOwner.revision,
        providerEventId: "evt-invoice-1",
        billingMode: OrgBillingMode.manual,
        planKey: "enterprise-private",
        scheduledPlanKey: "free",
        usageDelta: 30,
      })
    ).result;
    const billedReplay = (
      await fixture.sdk.call(OrgOperations.billingApply, {
        requestKey: billKey,
        orgId: company.id,
        expectedRevision: removedOldOwner.revision,
        providerEventId: "evt-invoice-1",
        billingMode: OrgBillingMode.manual,
        planKey: "enterprise-private",
        scheduledPlanKey: "free",
        usageDelta: 30,
      })
    ).result;
    const duplicateProviderEvent = (
      await fixture.sdk.call(OrgOperations.billingApply, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: billed.revision,
        providerEventId: "evt-invoice-1",
        usageDelta: 30,
      })
    ).result;
    const manualUsage = (
      await fixture.sdk.call(OrgOperations.billingApply, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: billed.revision,
        usageDelta: 5,
      })
    ).result;
    const budgetExceededCode = await codeOf(
      fixture.sdk.call(OrgOperations.billingApply, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: manualUsage.revision,
        usageDelta: 25,
      }),
    );

    const exported = (
      await fixture.sdk.call(OrgOperations.lifecycle, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: manualUsage.revision,
        action: OrgLifecycleAction.exportCopy,
      })
    ).result;
    const held = (
      await fixture.sdk.call(OrgOperations.lifecycle, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: exported.account.revision,
        action: OrgLifecycleAction.placeHold,
      })
    ).result;
    const released = (
      await fixture.sdk.call(OrgOperations.lifecycle, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: held.account.revision,
        action: OrgLifecycleAction.releaseHold,
      })
    ).result;
    const archived = (
      await fixture.sdk.call(OrgOperations.lifecycle, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: released.account.revision,
        action: OrgLifecycleAction.archive,
      })
    ).result;
    const purged = (
      await fixture.sdk.call(OrgOperations.lifecycle, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: archived.account.revision,
        action: OrgLifecycleAction.purgeItem,
        itemIds: [itemPurge],
      })
    ).result;
    const restoreKey = crypto.randomUUID();
    const restored = (
      await fixture.sdk.call(OrgOperations.lifecycle, {
        requestKey: restoreKey,
        orgId: company.id,
        expectedRevision: purged.account.revision,
        action: OrgLifecycleAction.restorePoint,
        itemIds: [itemKeep, itemPurge, itemRestoreFresh],
      })
    ).result;
    const restoredReplay = (
      await fixture.sdk.call(OrgOperations.lifecycle, {
        requestKey: restoreKey,
        orgId: company.id,
        expectedRevision: purged.account.revision,
        action: OrgLifecycleAction.restorePoint,
        itemIds: [itemKeep, itemPurge, itemRestoreFresh],
      })
    ).result;

    const staleMemberCode = await codeOf(
      fixture.sdk.call(OrgOperations.memberAction, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: 1,
        action: OrgMemberAction.enroll,
        memberId: memberB,
      }),
    );
    const staleBillingCode = await codeOf(
      fixture.sdk.call(OrgOperations.billingApply, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: 1,
        usageDelta: 1,
      }),
    );
    const staleLifecycleCode = await codeOf(
      fixture.sdk.call(OrgOperations.lifecycle, {
        requestKey: crypto.randomUUID(),
        orgId: company.id,
        expectedRevision: 1,
        action: OrgLifecycleAction.archive,
      }),
    );
    const missingOrgCode = await codeOf(
      fixture.sdk.call(OrgOperations.read, { orgId: crypto.randomUUID() }),
    );
    const digestMismatchCode = await codeOf(
      fixture.sdk.call(OrgOperations.onboard, {
        requestKey: onboardKey,
        name: "Different Org",
        kind: OrgAccountKind.personal,
        ownerMemberId: ownerA,
        planKey: "free",
      }),
    );
    const readBack = (await fixture.sdk.call(OrgOperations.read, { orgId: company.id })).result;

    return {
      ...guards,
      companyReplayMatches: companyReplay.id === company.id,
      invitedReplayMatches: invitedReplay.revision === invited.revision,
      seatFullCode,
      missingMemberCode,
      delegatedRole: delegated.members.find((m) => m.memberId === memberB)?.role,
      switchedWorkspaceMatches:
        switched.members.find((m) => m.memberId === memberB)?.activeWorkspaceId === targetWs,
      transferredNewOwner:
        transferred.members.find((m) => m.memberId === memberB)?.role === OrgMemberRole.owner,
      removedOldOwnerCount: removedOldOwner.members.length,
      billedReplayMatches: billedReplay.revision === billed.revision,
      duplicateProviderEventNoDoubleCharge: duplicateProviderEvent.usageConsumed === 30,
      budgetExceededCode,
      retainedCopyCount: restored.retainedCopyCount,
      blockedPurgedResurrection: restored.blockedResurrectionIds.includes(itemPurge),
      restoredFreshIncluded: restored.account.activeItemIds.includes(itemRestoreFresh),
      restoredReplayMatches: restoredReplay.account.revision === restored.account.revision,
      archivedFlag: readBack.account.archived,
      catalogPresent: readBack.catalog !== null,
      staleMemberCode,
      staleBillingCode,
      staleLifecycleCode,
      missingOrgCode,
      digestMismatchCode,
    };
  });
}

export async function providerAdaptersFullJourney() {
  const mock = startMockProviders();
  try {
    return await usingDelivery(async (fixture) => {
      const origin = mock.server.url.origin;
      const future = Date.now() + 600000;
      const slackMemberId = crypto.randomUUID();

      const ghKey = crypto.randomUUID();
      const github = (
        await fixture.sdk.call(AdapterOperations.register, {
          requestKey: ghKey,
          provider: AdapterProvider.github,
          name: "GitHub App Local",
          instanceUrl: `${origin}/github`,
          declaredVersion: "github-app-v1",
          deliveryMode: AdapterDeliveryMode.webhook,
          webhookSecret: "gh-secret-12345",
          accessToken: "ghs-initial-token",
          tokenExpiresAt: future,
          scopes: ["issues:read", "pull_requests:write"],
        })
      ).result;
      const githubReplay = (
        await fixture.sdk.call(AdapterOperations.register, {
          requestKey: ghKey,
          provider: AdapterProvider.github,
          name: "GitHub App Local",
          instanceUrl: `${origin}/github`,
          declaredVersion: "github-app-v1",
          deliveryMode: AdapterDeliveryMode.webhook,
          webhookSecret: "gh-secret-12345",
          accessToken: "ghs-initial-token",
          tokenExpiresAt: future,
          scopes: ["issues:read", "pull_requests:write"],
        })
      ).result;

      const ghPayload = '{"issue":42,"title":"Ship reviewed candidate"}';
      const ghBadSigCode = await codeOf(
        fixture.sdk.call(AdapterOperations.webhookIngest, {
          requestKey: crypto.randomUUID(),
          connectionId: github.id,
          deliveryId: "gh-bad-sig",
          instanceUrl: `${origin}/github`,
          externalActor: "reviewer",
          threadKey: "repo#42",
          rawPayload: ghPayload,
          signatureHex: "deadbeef",
          nowMs: 1000,
        }),
      );
      const ghBadSigLenMatchCode = await codeOf(
        fixture.sdk.call(AdapterOperations.webhookIngest, {
          requestKey: crypto.randomUUID(),
          connectionId: github.id,
          deliveryId: "gh-bad-sig-64",
          instanceUrl: `${origin}/github`,
          externalActor: "reviewer",
          threadKey: "repo#42",
          rawPayload: ghPayload,
          signatureHex: "0".repeat(64),
          nowMs: 1000,
        }),
      );
      const ghSig = signHmac("gh-secret-12345", ghPayload);
      const ghIngestKey = crypto.randomUUID();
      const ghEvent = (
        await fixture.sdk.call(AdapterOperations.webhookIngest, {
          requestKey: ghIngestKey,
          connectionId: github.id,
          deliveryId: "gh-delivery-1",
          instanceUrl: `${origin}/github`,
          externalActor: "reviewer",
          threadKey: "repo#42",
          rawPayload: ghPayload,
          signatureHex: ghSig,
          nowMs: 1000,
        })
      ).result;
      const ghEventReplay = (
        await fixture.sdk.call(AdapterOperations.webhookIngest, {
          requestKey: ghIngestKey,
          connectionId: github.id,
          deliveryId: "gh-delivery-1",
          instanceUrl: `${origin}/github`,
          externalActor: "reviewer",
          threadKey: "repo#42",
          rawPayload: ghPayload,
          signatureHex: ghSig,
          nowMs: 1000,
        })
      ).result;
      const ghDuplicate = (
        await fixture.sdk.call(AdapterOperations.webhookIngest, {
          requestKey: crypto.randomUUID(),
          connectionId: github.id,
          deliveryId: "gh-delivery-1",
          instanceUrl: `${origin}/github`,
          externalActor: "reviewer",
          threadKey: "repo#42",
          rawPayload: ghPayload,
          signatureHex: ghSig,
          nowMs: 1000,
        })
      ).result;

      const ghDispatchKey = crypto.randomUUID();
      const ghWriteBack = (
        await fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: ghDispatchKey,
          connectionId: github.id,
          action: "pr_review_comment",
          requiredScope: "pull_requests:write",
          targetKey: "repo#42",
          body: "Reviewed candidate digest approved.",
          nowMs: 2000,
        })
      ).result;
      const ghWriteBackReplay = (
        await fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: ghDispatchKey,
          connectionId: github.id,
          action: "pr_review_comment",
          requiredScope: "pull_requests:write",
          targetKey: "repo#42",
          body: "Reviewed candidate digest approved.",
          nowMs: 2000,
        })
      ).result;

      const revokedGh = (
        await fixture.sdk.call(AdapterOperations.register, {
          requestKey: crypto.randomUUID(),
          provider: AdapterProvider.github,
          name: "GitHub App Revoked",
          instanceUrl: `${origin}/github`,
          declaredVersion: "github-app-v1",
          webhookSecret: "gh-revoked-secret",
          accessToken: "ghs-old",
          tokenExpiresAt: future,
          scopes: ["pull_requests:write"],
        })
      ).result;
      const rotKey = crypto.randomUUID();
      const revokedUpdated = (
        await fixture.sdk.call(AdapterOperations.rotateToken, {
          requestKey: rotKey,
          connectionId: revokedGh.id,
          expectedRevision: revokedGh.revision,
          revoked: true,
        })
      ).result;
      const revokedReplay = (
        await fixture.sdk.call(AdapterOperations.rotateToken, {
          requestKey: rotKey,
          connectionId: revokedGh.id,
          expectedRevision: revokedGh.revision,
          revoked: true,
        })
      ).result;
      const revokedDispatchCode = await codeOf(
        fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: revokedGh.id,
          action: "pr_review_comment",
          requiredScope: "pull_requests:write",
          targetKey: "repo#99",
          body: "Should be blocked",
          nowMs: 2000,
        }),
      );
      const revokedIngestCode = await codeOf(
        fixture.sdk.call(AdapterOperations.webhookIngest, {
          requestKey: crypto.randomUUID(),
          connectionId: revokedGh.id,
          deliveryId: "gh-revoked-1",
          instanceUrl: `${origin}/github`,
          externalActor: "reviewer",
          threadKey: "repo#99",
          rawPayload: ghPayload,
          signatureHex: signHmac("gh-revoked-secret", ghPayload),
          nowMs: 2000,
        }),
      );

      const gitlab = (
        await fixture.sdk.call(AdapterOperations.register, {
          requestKey: crypto.randomUUID(),
          provider: AdapterProvider.gitlab,
          name: "GitLab Self-Managed 17.5",
          instanceUrl: `${origin}/gitlab`,
          declaredVersion: "17.5-self-managed",
          deliveryMode: AdapterDeliveryMode.webhook,
          webhookSecret: "gl-secret-12345",
          accessToken: "gitlab-token-v1",
          tokenExpiresAt: future,
          scopes: ["api:read"],
        })
      ).result;
      const glWrongInstanceCode = await codeOf(
        fixture.sdk.call(AdapterOperations.webhookIngest, {
          requestKey: crypto.randomUUID(),
          connectionId: gitlab.id,
          deliveryId: "gl-bad-host",
          instanceUrl: "http://127.0.0.1:9999/other-gitlab",
          externalActor: "maintainer",
          threadKey: "mr!7",
          rawPayload: '{"mr":7}',
          signatureHex: signHmac("gl-secret-12345", '{"mr":7}'),
          nowMs: 2000,
        }),
      );
      const glDeniedScopeCode = await codeOf(
        fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: gitlab.id,
          action: "mr_comment",
          requiredScope: "api:write",
          targetKey: "mr!7",
          body: "Needs write scope",
          nowMs: 2000,
        }),
      );
      const glRotated = (
        await fixture.sdk.call(AdapterOperations.rotateToken, {
          requestKey: crypto.randomUUID(),
          connectionId: gitlab.id,
          expectedRevision: gitlab.revision,
          accessToken: "gitlab-token-v2",
          tokenExpiresAt: future + 600000,
          scopes: ["api:read", "api:write"],
        })
      ).result;
      const glMrWrite = (
        await fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: gitlab.id,
          action: "mr_comment",
          requiredScope: "api:write",
          targetKey: "mr!7",
          body: "GitLab MR updated after rotation.",
          nowMs: 3000,
        })
      ).result;

      const jira = (
        await fixture.sdk.call(AdapterOperations.register, {
          requestKey: crypto.randomUUID(),
          provider: AdapterProvider.jira,
          name: "Jira Cloud OAuth",
          instanceUrl: `${origin}/jira`,
          declaredVersion: "jira-cloud-v3",
          deliveryMode: AdapterDeliveryMode.hostedHttp,
          webhookSecret: "jira-secret-12345",
          accessToken: "jira-oauth-1",
          tokenExpiresAt: 5000,
          scopes: ["write:jira-work"],
        })
      ).result;
      const jiraExpiredCode = await codeOf(
        fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: jira.id,
          action: "transition_issue",
          requiredScope: "write:jira-work",
          targetKey: "ENG-101",
          body: "Move to Done",
          nowMs: 6000,
        }),
      );
      const jiraForbiddenTransitionCode = await codeOf(
        fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: jira.id,
          action: "forbidden_transition",
          requiredScope: "write:jira-work",
          targetKey: "ENG-101",
          body: "Invalid transition",
          nowMs: 3000,
        }),
      );
      const jiraRemoteDeniedCode = await codeOf(
        fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: jira.id,
          action: "denied_remote_scope",
          requiredScope: "write:jira-work",
          targetKey: "ENG-101",
          body: "Denied by Jira",
          nowMs: 3000,
        }),
      );

      const slack = (
        await fixture.sdk.call(AdapterOperations.register, {
          requestKey: crypto.randomUUID(),
          provider: AdapterProvider.slack,
          name: "Slack Socket Mode",
          instanceUrl: `${origin}/slack`,
          declaredVersion: "slack-socket-v2",
          deliveryMode: AdapterDeliveryMode.socketMode,
          webhookSecret: "slack-secret-12345",
          accessToken: "slack-token-local-mock",
          tokenExpiresAt: future,
          scopes: ["chat:write"],
          actorMap: { U_ALICE: slackMemberId },
        })
      ).result;
      const slackPayload = '{"thread":"ts-100","text":"approve"}';
      const slackUnmappedCode = await codeOf(
        fixture.sdk.call(AdapterOperations.webhookIngest, {
          requestKey: crypto.randomUUID(),
          connectionId: slack.id,
          deliveryId: "slack-unmapped-1",
          instanceUrl: `${origin}/slack`,
          externalActor: "U_STRANGER",
          threadKey: "ts-100",
          rawPayload: slackPayload,
          signatureHex: signHmac("slack-secret-12345", slackPayload),
          requireMappedActor: true,
          nowMs: 3000,
        }),
      );
      const slackEvent = (
        await fixture.sdk.call(AdapterOperations.webhookIngest, {
          requestKey: crypto.randomUUID(),
          connectionId: slack.id,
          deliveryId: "slack-ev-1",
          instanceUrl: `${origin}/slack`,
          externalActor: "U_ALICE",
          threadKey: "ts-100",
          rawPayload: slackPayload,
          signatureHex: signHmac("slack-secret-12345", slackPayload),
          requireMappedActor: true,
          nowMs: 3000,
        })
      ).result;
      const slackRateLimitCode = await codeOf(
        fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: slack.id,
          action: "rate_limit_action",
          requiredScope: "chat:write",
          targetKey: "ts-100",
          body: "Burst reply",
          nowMs: 3000,
        }),
      );
      const slackReply = (
        await fixture.sdk.call(AdapterOperations.dispatch, {
          requestKey: crypto.randomUUID(),
          connectionId: slack.id,
          action: "thread_reply",
          requiredScope: "chat:write",
          targetKey: "ts-100",
          body: "Waiting turn acknowledged.",
          nowMs: 3000,
        })
      ).result;

      const staleRotateCode = await codeOf(
        fixture.sdk.call(AdapterOperations.rotateToken, {
          requestKey: crypto.randomUUID(),
          connectionId: gitlab.id,
          expectedRevision: 99,
          revoked: false,
        }),
      );
      const missingConnCode = await codeOf(
        fixture.sdk.call(AdapterOperations.rotateToken, {
          requestKey: crypto.randomUUID(),
          connectionId: crypto.randomUUID(),
          expectedRevision: 1,
          revoked: false,
        }),
      );
      const digestConflictCode = await codeOf(
        fixture.sdk.call(AdapterOperations.register, {
          requestKey: ghKey,
          provider: AdapterProvider.github,
          name: "Conflicting Name",
          instanceUrl: `${origin}/github`,
          declaredVersion: "github-app-v1",
          webhookSecret: "gh-secret-12345",
          accessToken: "ghs-initial-token",
          tokenExpiresAt: future,
          scopes: ["issues:read"],
        }),
      );
      const listed = (await fixture.sdk.call(AdapterOperations.list, { limit: 20 })).result;

      return {
        githubReplayMatches: githubReplay.id === github.id,
        ghBadSigCode,
        ghBadSigLenMatchCode,
        ghEventDuplicate: ghEvent.duplicate,
        ghEventReplayMatches: ghEventReplay.deliveryId === ghEvent.deliveryId,
        ghDuplicateFlag: ghDuplicate.duplicate,
        ghWriteBackStatus: ghWriteBack.httpStatus,
        ghWriteBackReplayMatches: ghWriteBackReplay.httpStatus === ghWriteBack.httpStatus,
        revokedUpdatedFlag: revokedUpdated.revoked,
        revokedReplayMatches: revokedReplay.revision === revokedUpdated.revision,
        revokedDispatchCode,
        revokedIngestCode,
        glWrongInstanceCode,
        glDeniedScopeCode,
        glRotatedRev: glRotated.revision,
        glMrWriteStatus: glMrWrite.httpStatus,
        jiraExpiredCode,
        jiraForbiddenTransitionCode,
        jiraRemoteDeniedCode,
        slackUnmappedCode,
        slackMappedMemberMatches: slackEvent.mappedMemberId === slackMemberId,
        slackRateLimitCode,
        slackReplyStatus: slackReply.httpStatus,
        staleRotateCode,
        missingConnCode,
        digestConflictCode,
        listedConnections: listed.connections.length,
        listedEvents: listed.events.length,
        mockRequestCount: mock.requests.length,
      };
    });
  } finally {
    await mock.server.stop(true);
  }
}
