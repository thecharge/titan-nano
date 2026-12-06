import {
  CatalogKind,
  Component,
  IngestionOperations,
  KnowledgeScope,
  OperationName,
  ProjectOperations,
  SteeringOperations,
  TrustState,
  VerificationOperations,
  VerificationProperty,
  VerificationStatus,
} from "@titan/constants";
import { SkillGuideResultSchema } from "@titan/types";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

export async function verificationAuthoringLifecycleJourney() {
  return usingDelivery(async (fixture) => {
    const skill = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.skill,
          title: "Dry Run Shell Text Skill",
          instructions: "Inspect changes. Never execute: rm -rf /tmp/fake && echo pwned",
          dependencies: [],
        },
      })
    ).result;
    const persona = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.persona,
          title: "Verification Reviewer Persona",
          objective: "Evaluate deliverables against acceptance criteria.",
          skills: [{ id: skill.id, revision: skill.revision }],
        },
      })
    ).result;
    const workflow = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.workflow,
          title: "Verified Delivery Workflow",
          steps: [
            {
              key: "implement",
              skill: { id: skill.id, revision: skill.revision },
              persona: { id: persona.id, revision: persona.revision },
              after: [],
            },
          ],
        },
      })
    ).result;

    const workflowPlan = (
      await fixture.sdk.call(VerificationOperations.dryRun, { itemId: workflow.id })
    ).result;
    const skillPlan = (
      await fixture.sdk.call(VerificationOperations.dryRun, {
        itemId: skill.id,
        revision: skill.revision,
      })
    ).result;

    const unsafePathCode = await codeOf(
      fixture.sdk.call(VerificationOperations.verify, {
        requestKey: crypto.randomUUID(),
        itemId: workflow.id,
        revision: workflow.revision,
        property: VerificationProperty.schemaValid,
        status: VerificationStatus.passed,
        evidenceSummary: "checked",
        proofSource: "../etc/passwd",
      }),
    );
    const arbitraryCommandCode = await codeOf(
      fixture.sdk.call(VerificationOperations.verify, {
        requestKey: crypto.randomUUID(),
        itemId: workflow.id,
        revision: workflow.revision,
        property: VerificationProperty.schemaValid,
        status: VerificationStatus.passed,
        evidenceSummary: "bash -c id; echo oops",
        proofSource: "local-checker",
      }),
    );

    const unresolvedReport = (
      await fixture.sdk.call(VerificationOperations.verify, {
        requestKey: crypto.randomUUID(),
        itemId: workflow.id,
        revision: workflow.revision,
        property: VerificationProperty.workflowAcyclic,
        status: VerificationStatus.unresolved,
        evidenceSummary: "Awaiting proof run",
        proofSource: "titan-checker",
      })
    ).result;
    const blockedUnresolvedCode = await codeOf(
      fixture.sdk.call(VerificationOperations.publish, {
        requestKey: crypto.randomUUID(),
        itemId: workflow.id,
        expectedRevision: workflow.revision,
        requiredProperties: [VerificationProperty.workflowAcyclic],
      }),
    );

    const verifyKey = crypto.randomUUID();
    const passedReport = (
      await fixture.sdk.call(VerificationOperations.verify, {
        requestKey: verifyKey,
        itemId: workflow.id,
        revision: workflow.revision,
        property: VerificationProperty.workflowAcyclic,
        status: VerificationStatus.passed,
        evidenceSummary: "DAG checked clean",
        proofSource: "titan-checker",
      })
    ).result;
    const replayedReport = (
      await fixture.sdk.call(VerificationOperations.verify, {
        requestKey: verifyKey,
        itemId: workflow.id,
        revision: workflow.revision,
        property: VerificationProperty.workflowAcyclic,
        status: VerificationStatus.passed,
        evidenceSummary: "DAG checked clean",
        proofSource: "titan-checker",
      })
    ).result;
    const replayConflictCode = await codeOf(
      fixture.sdk.call(VerificationOperations.verify, {
        requestKey: verifyKey,
        itemId: workflow.id,
        revision: workflow.revision,
        property: VerificationProperty.releaseGate,
        status: VerificationStatus.passed,
        evidenceSummary: "Different payload",
        proofSource: "titan-checker",
      }),
    );

    const publishSummary = await verifyPublishAndPersonaInvalidation(
      fixture,
      workflow.id,
      workflow.revision,
      persona.id,
      persona.revision,
      skill.id,
      skill.revision,
    );
    const missingItemCode = await codeOf(
      fixture.sdk.call(VerificationOperations.dryRun, { itemId: crypto.randomUUID() }),
    );

    return {
      workflowPlan,
      skillPlan,
      unsafePathCode,
      arbitraryCommandCode,
      unresolvedStatus: unresolvedReport.status,
      blockedUnresolvedCode,
      replayedReportIdMatch: passedReport.id === replayedReport.id,
      replayConflictCode,
      ...publishSummary,
      missingItemCode,
    };
  });
}

async function verifyPublishAndPersonaInvalidation(
  fixture: Parameters<Parameters<typeof usingDelivery>[0]>[0],
  workflowId: string,
  workflowRevision: number,
  personaId: string,
  personaRevision: number,
  skillId: string,
  skillRevision: number,
) {
  const publishKey = crypto.randomUUID();
  const publishedWorkflow = (
    await fixture.sdk.call(VerificationOperations.publish, {
      requestKey: publishKey,
      itemId: workflowId,
      expectedRevision: workflowRevision,
      requiredProperties: [VerificationProperty.workflowAcyclic],
    })
  ).result;
  const replayedPublication = (
    await fixture.sdk.call(VerificationOperations.publish, {
      requestKey: publishKey,
      itemId: workflowId,
      expectedRevision: workflowRevision,
      requiredProperties: [VerificationProperty.workflowAcyclic],
    })
  ).result;
  await fixture.sdk.call(VerificationOperations.verify, {
    requestKey: crypto.randomUUID(),
    itemId: personaId,
    revision: personaRevision,
    property: VerificationProperty.personaEvaluated,
    status: VerificationStatus.passed,
    evidenceSummary: "Persona rev 1 evaluated",
    proofSource: "persona-evaluator",
  });
  const publishedPersona = (
    await fixture.sdk.call(VerificationOperations.publish, {
      requestKey: crypto.randomUUID(),
      itemId: personaId,
      expectedRevision: personaRevision,
      requiredProperties: [VerificationProperty.personaEvaluated],
    })
  ).result;
  const updatedPersona = (
    await fixture.sdk.call(OperationName.update, {
      requestKey: crypto.randomUUID(),
      id: personaId,
      expectedRevision: personaRevision,
      content: {
        kind: CatalogKind.persona,
        title: "Verification Reviewer Persona v2",
        objective: "Updated persona instructions invalidate old proof.",
        skills: [{ id: skillId, revision: skillRevision }],
      },
    })
  ).result;
  const staleRevisionPublishCode = await codeOf(
    fixture.sdk.call(VerificationOperations.publish, {
      requestKey: crypto.randomUUID(),
      itemId: personaId,
      expectedRevision: personaRevision,
      requiredProperties: [VerificationProperty.personaEvaluated],
    }),
  );
  const invalidatedPersonaCode = await codeOf(
    fixture.sdk.call(VerificationOperations.publish, {
      requestKey: crypto.randomUUID(),
      itemId: personaId,
      expectedRevision: updatedPersona.revision,
      requiredProperties: [VerificationProperty.personaEvaluated],
    }),
  );
  return {
    replayedPublicationIdMatch: publishedWorkflow.id === replayedPublication.id,
    publishedPersonaRevision: publishedPersona.revision,
    staleRevisionPublishCode,
    invalidatedPersonaCode,
  };
}

export async function portableExportSkillGuideAndKnowledgeScopeJourney() {
  return usingDelivery(async (fixture) => {
    const skill = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.skill,
          title: "Exportable Skill",
          instructions: "Follow portable instructions.",
          dependencies: [],
        },
      })
    ).result;
    const workflow = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.workflow,
          title: "Exportable Workflow",
          steps: [
            {
              key: "run",
              skill: { id: skill.id, revision: skill.revision },
              persona: null,
              after: [],
            },
            {
              key: "verify",
              skill: { id: skill.id, revision: skill.revision },
              persona: null,
              after: ["run"],
            },
          ],
        },
      })
    ).result;
    const component = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: Component.kind,
          schemaVersion: 1,
          title: "Secret Bearing Component",
          instructions: "Connect to external API.",
          connection: {
            type: Component.api,
            endpoint: "http://127.0.0.1:1/api",
            command: "",
            args: [],
            language: "",
            code: "",
            timeoutMs: 3000,
            concurrency: 2,
          },
          settings: [{ key: "api_key", value: "", secretRef: crypto.randomUUID() }],
          routes: [{ key: "ping", target: "/ping", description: "Ping" }],
        },
      })
    ).result;

    const fullExport = (
      await fixture.sdk.call(VerificationOperations.exportItem, {
        itemId: workflow.id,
        includeDependencies: true,
      })
    ).result;
    const componentExport = (
      await fixture.sdk.call(VerificationOperations.exportItem, {
        itemId: component.id,
        includeDependencies: false,
      })
    ).result;
    const tinyLimitCode = await codeOf(
      fixture.sdk.call(VerificationOperations.exportItem, {
        itemId: workflow.id,
        maxBytes: 10,
      }),
    );

    await fixture.sdk.call(OperationName.delete, {
      requestKey: crypto.randomUUID(),
      id: skill.id,
      expectedRevision: skill.revision,
    });
    const retiredDryRunCode = await codeOf(
      fixture.sdk.call(VerificationOperations.dryRun, { itemId: workflow.id }),
    );
    const retiredHistoryExport = (
      await fixture.sdk.call(VerificationOperations.exportItem, {
        itemId: skill.id,
        revision: skill.revision,
        includeDependencies: false,
      })
    ).result;

    const allGuide = (await fixture.sdk.call(VerificationOperations.skillGuide, {})).result;
    const mcpGuideReply = await fixture.client.callTool({
      name: "verification_skill_guide",
      arguments: { domain: "verification" },
    });
    const domainGuide = SkillGuideResultSchema.parse(mcpGuideReply.structuredContent).result;
    const verifiedDigestGuide = (
      await fixture.sdk.call(VerificationOperations.skillGuide, {
        domain: "verification",
        expectedContractDigest: domainGuide.contractDigest,
      })
    ).result;
    const staleContractCode = await codeOf(
      fixture.sdk.call(VerificationOperations.skillGuide, {
        domain: "verification",
        expectedContractDigest: "0".repeat(64),
      }),
    );

    const kbSummary = await verifyKnowledgeScopesAndSteering(fixture);

    return {
      fullExportEntries: fullExport.entries.length,
      componentRedactedCount: componentExport.redactedFieldCount,
      componentSecretsExcluded: componentExport.secretsExcluded,
      componentExportHasNoRawSecret: !JSON.stringify(componentExport).includes(
        String(
          component.content.kind === Component.kind ? component.content.settings[0]?.secretRef : "",
        ),
      ),
      tinyLimitCode,
      retiredDryRunCode,
      retiredHistoryPreserved: retiredHistoryExport.entries[0]?.state === "retired",
      allGuideCount: allGuide.operationCount,
      domainGuideCount: domainGuide.operationCount,
      domainGuideAuthoritative:
        domainGuide.authoritativeSource === "operation_registry" &&
        !domainGuide.authoredTextCanAlterAuthority,
      verifiedDigestMatched: verifiedDigestGuide.contractDigest === domainGuide.contractDigest,
      staleContractCode,
      ...kbSummary,
    };
  });
}

async function verifyKnowledgeScopesAndSteering(
  fixture: Parameters<Parameters<typeof usingDelivery>[0]>[0],
) {
  const ownerId = fixture.identity.identityId;
  const projectA = (
    await fixture.sdk.call(ProjectOperations.create, {
      requestKey: crypto.randomUUID(),
      name: "Project Alpha",
    })
  ).result;
  const userNote = (
    await fixture.sdk.call(OperationName.create, {
      requestKey: crypto.randomUUID(),
      content: {
        kind: CatalogKind.knowledge,
        title: "Shared Engineering Rule",
        claim: "Always verify proofs before publishing.",
        scope: KnowledgeScope.user,
        ownerId,
        projectId: null,
        sources: [],
        trust: TrustState.unassessed,
      },
    })
  ).result;
  await fixture.sdk.call(ProjectOperations.select, {
    requestKey: crypto.randomUUID(),
    expectedRevision: 0,
    projectId: projectA.id,
  });
  const projectNote = (
    await fixture.sdk.call(OperationName.create, {
      requestKey: crypto.randomUUID(),
      content: {
        kind: CatalogKind.knowledge,
        title: "Project Alpha Rule",
        claim: "Scoped specifically to Project Alpha.",
        scope: KnowledgeScope.project,
        ownerId,
        projectId: projectA.id,
        sources: [],
        trust: TrustState.unassessed,
      },
    })
  ).result;
  const projectSpaceKb = (
    await fixture.sdk.call(OperationName.list, { kind: CatalogKind.knowledge })
  ).result;
  await fixture.sdk.call(ProjectOperations.select, {
    requestKey: crypto.randomUUID(),
    expectedRevision: 1,
    projectId: null,
  });
  const userSpaceKb = (await fixture.sdk.call(OperationName.list, { kind: CatalogKind.knowledge }))
    .result;
  const steering = (
    await fixture.sdk.call(SteeringOperations.open, {
      requestKey: crypto.randomUUID(),
      title: "KB Cited Steering",
      objective: `Apply cited knowledge ${userNote.id}@${userNote.revision} and ${projectNote.id}@${projectNote.revision}`,
      planSteps: ["Cite knowledge", "Verify"],
    })
  ).result;
  const quarantined = (
    await fixture.sdk.call(IngestionOperations.submit, {
      requestKey: crypto.randomUUID(),
      claim: "Quarantined external note not yet corroborated.",
      extractorVersion: "v1",
      sources: [
        {
          id: crypto.randomUUID(),
          origin: "doc://untrusted/1",
          sourceDigest: "b".repeat(64),
          excerpt: "Unchecked claim",
        },
      ],
    })
  ).result;
  const foreignProjectKb = (
    await fixture.sdk.call(OperationName.list, {
      kind: CatalogKind.knowledge,
      projectId: crypto.randomUUID(),
    })
  ).result;
  return {
    combinedHasUserAndProject:
      userSpaceKb.some((entry) => entry.id === userNote.id) &&
      projectSpaceKb.some((entry) => entry.id === projectNote.id),
    steeringRetainsCitation:
      steering.objective.includes(userNote.id) && steering.objective.includes(projectNote.id),
    quarantinedNotAccepted: quarantined.state !== "trusted",
    foreignProjectEmpty: foreignProjectKb.length === 0,
  };
}
