import {
  CatalogKind,
  DemandOperations,
  ExtensionOperations,
  ExtensionProvider,
  FederationMode,
  FederationOperations,
  OperationName,
  PlatformOperations,
  RunOperations,
  VerificationOperations,
  VerificationProperty,
  VerificationStatus,
} from "@titan/constants";
import { CatalogResultSchema } from "@titan/types";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

export async function wave10DocsAuthoringAndBoundaryTracesJourney() {
  return usingDelivery(async (fixture) => {
    const floatRes = await fetch(new URL(`/api/v1/${OperationName.get}`, fixture.server.url), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: crypto.randomUUID(), revision: 1.5 }),
    });
    const negativeRes = await fetch(new URL(`/api/v1/${OperationName.get}`, fixture.server.url), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: crypto.randomUUID(), revision: -3 }),
    });
    const overflowRes = await fetch(new URL(`/api/v1/${OperationName.get}`, fixture.server.url), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: crypto.randomUUID(), revision: Number.MAX_SAFE_INTEGER + 100 }),
    });

    const docReply = await fixture.client.callTool({
      name: "catalog_create",
      arguments: {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.template,
          schemaVersion: 1,
          title: "Product Guide Template",
          format: "markdown",
          body: "# {{heading}}\n\n{{summary}}",
          fields: [
            { key: "heading", type: "string" },
            { key: "summary", type: "string" },
          ],
        },
      },
    });
    const doc = CatalogResultSchema.parse(docReply.structuredContent).result;
    const preview = (
      await fixture.sdk.call(OperationName.templateRender, {
        id: doc.id,
        revision: doc.revision,
        values: { heading: "Titan v2 Guide", summary: "Checked product guide output." },
      })
    ).result;
    const staleEditCode = await codeOf(
      fixture.sdk.call(OperationName.update, {
        requestKey: crypto.randomUUID(),
        id: doc.id,
        expectedRevision: 99,
        content: doc.content,
      }),
    );
    await fixture.sdk.call(VerificationOperations.verify, {
      requestKey: crypto.randomUUID(),
      itemId: doc.id,
      revision: doc.revision,
      property: VerificationProperty.schemaValid,
      status: VerificationStatus.failed,
      evidenceSummary: "Plain language check failed before edit",
      proofSource: "doc-checker",
    });
    const blockedDocPublishCode = await codeOf(
      fixture.sdk.call(VerificationOperations.publish, {
        requestKey: crypto.randomUUID(),
        itemId: doc.id,
        expectedRevision: doc.revision,
        requiredProperties: [VerificationProperty.schemaValid],
      }),
    );
    await fixture.sdk.call(VerificationOperations.verify, {
      requestKey: crypto.randomUUID(),
      itemId: doc.id,
      revision: doc.revision,
      property: VerificationProperty.schemaValid,
      status: VerificationStatus.passed,
      evidenceSummary: "Plain language and link checks passed",
      proofSource: "doc-checker",
    });
    const publishedDoc = (
      await fixture.sdk.call(VerificationOperations.publish, {
        requestKey: crypto.randomUUID(),
        itemId: doc.id,
        expectedRevision: doc.revision,
        requiredProperties: [VerificationProperty.schemaValid],
      })
    ).result;
    const docsPage = await fetch(new URL("/dashboard?view=docs", fixture.server.url));
    const events = (await fixture.sdk.call(OperationName.eventsRead, { limit: 20 })).result;

    return {
      invalidNumbersRejected:
        floatRes.status === 400 && negativeRes.status === 400 && overflowRes.status === 400,
      previewRendered: preview.text.includes("Titan v2 Guide"),
      staleEditCode,
      blockedDocPublishCode,
      publishedDocRevision: publishedDoc.revision,
      docsPageStatus: docsPage.status,
      docEventRetained: events.events.some((entry) => entry.entryId === doc.id),
    };
  });
}

export async function wave10PrivateExtensionAndCrossTitanTurnsJourney() {
  return usingDelivery(async (fixture) => {
    const starter = (
      await fixture.sdk.call(PlatformOperations.starterSync, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-private-ext",
        title: "Private Extension Starter",
        version: 1,
        body: "Declarative extension manifest for private consumer.",
      })
    ).result;
    const ext = (
      await fixture.sdk.call(ExtensionOperations.install, {
        requestKey: crypto.randomUUID(),
        namespace: "private_ext",
        version: "1.0.0",
        coreApiVersion: 1,
        provider: ExtensionProvider.github,
        capabilities: ["repo:read"],
        operations: ["private.inspect"],
      })
    ).result;
    const updatedExt = (
      await fixture.sdk.call(ExtensionOperations.update, {
        id: ext.id,
        expectedRevision: ext.revision,
        requestKey: crypto.randomUUID(),
        version: "1.1.0",
        coreApiVersion: 1,
        capabilities: ["repo:read"],
        operations: ["private.inspect"],
      })
    ).result;
    const removedExt = (
      await fixture.sdk.call(ExtensionOperations.remove, {
        id: updatedExt.id,
        expectedRevision: updatedExt.revision,
        requestKey: crypto.randomUUID(),
      })
    ).result;

    const hosted = (
      await fixture.sdk.call(FederationOperations.join, {
        requestKey: crypto.randomUUID(),
        orgId: "acme-x",
        name: "hosted-hub",
        mode: FederationMode.hosted,
        isCoordinator: true,
      })
    ).result;
    const localNode = (
      await fixture.sdk.call(FederationOperations.join, {
        requestKey: crypto.randomUUID(),
        orgId: "acme-x",
        name: "local-peer",
        mode: FederationMode.local,
        parentNodeId: hosted.id,
      })
    ).result;
    const demand = (
      await fixture.sdk.call(DemandOperations.create, {
        requestKey: crypto.randomUUID(),
        title: "Cross-Titan Planned Turn",
        goal: "Complete turn on local peer and arbitrate on hosted hub.",
        budgetLimit: 50,
        turns: [
          {
            key: "turn_local",
            personaDuty: "local-opencode-worker",
            after: [],
            evidenceGates: ["tests_pass"],
            budgetCost: 10,
          },
        ],
      })
    ).result;
    const dispatched = (
      await fixture.sdk.call(DemandOperations.dispatch, {
        requestKey: crypto.randomUUID(),
        id: demand.id,
        expectedRevision: demand.revision,
        turnKey: "turn_local",
        markComplete: true,
      })
    ).result;
    const packeted = (
      await fixture.sdk.call(DemandOperations.packet, {
        requestKey: crypto.randomUUID(),
        id: dispatched.id,
        expectedRevision: dispatched.revision,
        candidateDigest: "a".repeat(64),
        passedChecks: ["tests_pass"],
        challengerActorId: crypto.randomUUID(),
        builderActorId: crypto.randomUUID(),
        evidenceLinks: ["proof://wave10"],
      })
    ).result;
    const released = (
      await fixture.sdk.call(DemandOperations.release, {
        requestKey: crypto.randomUUID(),
        id: packeted.id,
        expectedRevision: packeted.revision,
        stage: "deployed",
        releaseAuthorityGranted: true,
      })
    ).result;
    const lateSettlementCode = await codeOf(
      fixture.sdk.call(DemandOperations.release, {
        requestKey: crypto.randomUUID(),
        id: packeted.id,
        expectedRevision: packeted.revision,
        stage: "deployed",
        releaseAuthorityGranted: true,
      }),
    );

    const cancelRace = await verifyCancelVsResultTrace(fixture);
    return {
      starterSynced: starter.state === "installed",
      extLifecycleComplete: updatedExt.activeVersion === "1.1.0" && removedExt.state === "removed",
      crossTitanLinked: localNode.parentNodeId === hosted.id,
      demandReleasedState: released.state,
      lateSettlementCode,
      ...cancelRace,
    };
  });
}

async function verifyCancelVsResultTrace(
  fixture: Parameters<Parameters<typeof usingDelivery>[0]>[0],
) {
  const skill = (
    await fixture.sdk.call(OperationName.create, {
      requestKey: crypto.randomUUID(),
      content: {
        kind: CatalogKind.skill,
        title: "OpenCode Assignment Skill",
        instructions: "Work assigned turn.",
        dependencies: [],
      },
    })
  ).result;
  const workflow = (
    await fixture.sdk.call(OperationName.create, {
      requestKey: crypto.randomUUID(),
      content: {
        kind: CatalogKind.workflow,
        title: "OpenCode Recovery Workflow",
        steps: [
          {
            key: "turn_one",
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
      brief: "Test interrupted OpenCode turn and revocation race.",
    })
  ).result;
  const sessionId = crypto.randomUUID();
  const claimed = (
    await fixture.sdk.call(RunOperations.claim, {
      id: run.id,
      requestKey: crypto.randomUUID(),
      expectedRevision: run.revision,
      step: "turn_one",
      sessionId,
      harness: "opencode",
    })
  ).result;
  const token = claimed.steps[0]?.token ?? "";
  const cancelled = (
    await fixture.sdk.call(RunOperations.cancel, {
      id: run.id,
      requestKey: crypto.randomUUID(),
      expectedRevision: claimed.revision,
    })
  ).result;
  const lateFinishCode = await codeOf(
    fixture.sdk.call(RunOperations.finish, {
      id: run.id,
      requestKey: crypto.randomUUID(),
      expectedRevision: cancelled.revision,
      step: "turn_one",
      sessionId,
      token,
      success: true,
      output: "Late OpenCode result after cancel",
    }),
  );
  return {
    cancelledState: cancelled.state,
    lateFinishAfterCancelCode: lateFinishCode,
  };
}
