import { createHash } from "node:crypto";
import {
  checkEvaluatorBatch,
  checkFormalFormula,
  checkSourceCoverage,
  computeCorroboration,
  evaluateCandidate,
} from "@titan/catalog";
import {
  CalibrationOperations,
  DirectiveKind,
  GateMode,
  IngestionOperations,
  PredictionLabel,
  SteeringOperations,
} from "@titan/constants";
import { CalibrationResultSchema, IngestionResultSchema, SteeringResultSchema } from "@titan/types";
import { codeOf, postForm, usingDelivery } from "./workspace-delivery.ts";

function sha(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function sourceItem(
  id: string,
  origin: string,
  sourceDigest: string,
  excerpt: string,
  copiedFromId: string | null = null,
  eligible = true,
  retracted = false,
) {
  return {
    id,
    origin,
    sourceDigest: sha(sourceDigest),
    excerpt,
    copiedFromId,
    eligible,
    retracted,
  };
}

export function ingestionChecksUnitCases() {
  const srcA = crypto.randomUUID();
  const srcB = crypto.randomUUID();
  const srcC = crypto.randomUUID();
  const omitted = checkSourceCoverage("All teams ship checks.", [
    sourceItem(srcA, "policy-a", "d1", "All teams ship checks before 2026-06-01."),
  ]);
  const formalOk = checkFormalFormula("latency <= 100");
  const formalNone = checkFormalFormula(null);
  const formalQuant = checkFormalFormula("for all x: x > 0");
  const formalBad = checkFormalFormula("x <= 5 && x >= 10");
  const batchShort = checkEvaluatorBatch(2, [{ pairId: "m1", probability: 0.8 }]);
  const batchInvalid = checkEvaluatorBatch(1, [{ pairId: "m1", probability: 1.5 }]);
  const batchOk = checkEvaluatorBatch(1, [{ pairId: "m1", probability: 0.9 }]);
  const evalWeak = evaluateCandidate(
    "Service must not fail under 10 retries.",
    "retries <= 10",
    [
      {
        id: "m1",
        text: "Service must not fail under 20 retries.",
        contradictsClaim: true,
        killed: false,
      },
      {
        id: "m2",
        text: "Service must not not fail under 10 retries.",
        contradictsClaim: true,
        killed: false,
      },
      { id: "m3", text: "Ticket ABC-123 changed.", contradictsClaim: true, killed: false },
      { id: "m4", text: "Equivalent rewording.", contradictsClaim: false, killed: false },
    ],
    1,
    [{ pairId: "m1", probability: 0.5 }],
  );
  const evalKilled = evaluateCandidate(
    "Budget limit is 10.",
    "budget <= 10",
    [{ id: "m5", text: "Budget limit is 5.", contradictsClaim: true, killed: true }],
    1,
    [{ pairId: "m5", probability: 0.95 }],
  );
  const corrCopied = computeCorroboration(
    [
      sourceItem(srcA, "origin-1", "digest-1", "Fact A", null, true, false),
      sourceItem(srcB, "origin-2", "digest-2", "Fact A copy", srcA, true, false),
      sourceItem(srcC, "origin-3", "digest-3", "Independent fact", null, true, false),
    ],
    false,
  );
  const corrRetracted = computeCorroboration(
    [
      sourceItem(srcA, "origin-1", "digest-1", "Fact A", null, false, true),
      sourceItem(srcB, "origin-2", "digest-2", "Fact A copy", srcA, true, false),
    ],
    true,
  );
  return {
    omitted,
    formalOk,
    formalNone,
    formalQuant,
    formalBad,
    batchShort,
    batchInvalid,
    batchOk,
    weakExcluded: evalWeak.excludedCount,
    weakEquivalent: evalWeak.equivalentCount,
    weakUnassessed: evalWeak.unassessed,
    killedCount: evalKilled.killedCount,
    killedUnassessed: evalKilled.unassessed,
    copiedGroups: corrCopied.independentGroups,
    copiedEligible: corrCopied.eligibleGroups,
    retractedGroups: corrRetracted.independentGroups,
    retractedEligible: corrRetracted.eligibleGroups,
    retractedConflict: corrRetracted.hasContradiction,
  };
}

export async function ingestionLifecycleJourney() {
  return usingDelivery(async (fixture) => {
    const src1 = crypto.randomUUID();
    const src2 = crypto.randomUUID();
    const src3 = crypto.randomUUID();
    const omit = (
      await fixture.sdk.call(IngestionOperations.submit, {
        requestKey: crypto.randomUUID(),
        claim: "Deployments require verification.",
        extractorVersion: "v1",
        sources: [
          sourceItem(
            src1,
            "sec-doc",
            "dig-omit",
            "Deployments require verification by 2026-09-01.",
          ),
        ],
      })
    ).result;
    const omitEvalCode = await codeOf(
      fixture.sdk.call(IngestionOperations.evaluate, {
        requestKey: crypto.randomUUID(),
        id: omit.id,
        expectedRevision: omit.revision,
        mutants: [
          {
            id: "m1",
            text: "Deployments skip verification.",
            contradictsClaim: true,
            killed: true,
          },
        ],
        expectedBatchSize: 1,
        evaluatorBatch: [{ pairId: "m1", probability: 0.9 }],
      }),
    );
    const submitKey = crypto.randomUUID();
    const submitArgs = {
      requestKey: submitKey,
      claim: "Deployments require verification by 2026-09-01.",
      extractorVersion: "v1",
      policyRevision: 2,
      sources: [
        sourceItem(src1, "sec-doc", "dig-1", "Deployments require verification by 2026-09-01."),
      ],
    };
    const createdReply = await fixture.client.callTool({
      name: "ingestion_submit",
      arguments: submitArgs,
    });
    const created = IngestionResultSchema.parse(createdReply.structuredContent).result;
    const replayed = (await fixture.sdk.call(IngestionOperations.submit, submitArgs)).result;
    const staleEval = (
      await fixture.sdk.call(IngestionOperations.evaluate, {
        requestKey: crypto.randomUUID(),
        id: created.id,
        expectedRevision: created.revision,
        formula: "x <= 5 && x >= 10",
        mutants: [{ id: "m1", text: "No verification.", contradictsClaim: true, killed: false }],
        expectedBatchSize: 1,
        evaluatorBatch: [{ pairId: "m1", probability: 0.9 }],
      })
    ).result;
    const blockedBeforePass = await codeOf(
      fixture.sdk.call(IngestionOperations.publish, {
        requestKey: crypto.randomUUID(),
        id: created.id,
        expectedRevision: staleEval.revision,
        currentPolicyRevision: 2,
      }),
    );
    const passedEval = (
      await fixture.sdk.call(IngestionOperations.evaluate, {
        requestKey: crypto.randomUUID(),
        id: created.id,
        expectedRevision: staleEval.revision,
        formula: "checks >= 1",
        mutants: [
          { id: "m2", text: "Deployments skip checks.", contradictsClaim: true, killed: true },
        ],
        expectedBatchSize: 1,
        evaluatorBatch: [{ pairId: "m2", probability: 0.95 }],
      })
    ).result;
    const policyMismatch = await codeOf(
      fixture.sdk.call(IngestionOperations.publish, {
        requestKey: crypto.randomUUID(),
        id: created.id,
        expectedRevision: passedEval.revision,
        currentPolicyRevision: 3,
      }),
    );
    const corroborated = (
      await fixture.sdk.call(IngestionOperations.corroborate, {
        requestKey: crypto.randomUUID(),
        id: created.id,
        expectedRevision: passedEval.revision,
        additionalSources: [
          sourceItem(src2, "sec-mirror", "dig-2", "Copy of doc", src1),
          sourceItem(src3, "audit-log", "dig-3", "Independent check"),
        ],
      })
    ).result;
    const published = (
      await fixture.sdk.call(IngestionOperations.publish, {
        requestKey: crypto.randomUUID(),
        id: created.id,
        expectedRevision: corroborated.revision,
        currentPolicyRevision: 2,
      })
    ).result;
    const trustedBefore = (await fixture.sdk.call(IngestionOperations.list, { trustedOnly: true }))
      .result;
    const retractKey = crypto.randomUUID();
    const retracted = (
      await fixture.sdk.call(IngestionOperations.retract, {
        requestKey: retractKey,
        sourceId: src1,
      })
    ).result;
    const retractReplay = (
      await fixture.sdk.call(IngestionOperations.retract, {
        requestKey: retractKey,
        sourceId: src1,
      })
    ).result;
    const afterRetract = (await fixture.sdk.call(IngestionOperations.read, { id: created.id }))
      .result;
    const trustedAfter = (await fixture.sdk.call(IngestionOperations.list, { trustedOnly: true }))
      .result;
    return {
      omitState: omit.state,
      omitEvalCode,
      replayedSame: replayed.id === created.id,
      contradictoryState: staleEval.state,
      blockedBeforePass,
      policyMismatch,
      corroborationGroups: corroborated.corroboration?.independentGroups,
      publishedState: published.state,
      trustedBeforeCount: trustedBefore.length,
      retractedCount: retracted.affectedIds.length,
      retractReplaySame: retractReplay.affectedIds.length === retracted.affectedIds.length,
      afterRetractState: afterRetract.state,
      afterRetractGroups: afterRetract.corroboration?.independentGroups,
      trustedAfterCount: trustedAfter.length,
    };
  });
}

export async function ingestionEdgeAndConflictGuards() {
  return usingDelivery(async (fixture) => {
    const src1 = crypto.randomUUID();
    const src2 = crypto.randomUUID();
    const src3 = crypto.randomUUID();
    const item = (
      await fixture.sdk.call(IngestionOperations.submit, {
        requestKey: crypto.randomUUID(),
        claim: "Check runs daily.",
        extractorVersion: "v1",
        sources: [
          sourceItem(src1, "origin-a", "d-a", "Check runs daily."),
          sourceItem(src2, "origin-b", "d-b", "Check runs daily."),
        ],
      })
    ).result;
    const evalKey = crypto.randomUUID();
    const evalInput = {
      requestKey: evalKey,
      id: item.id,
      expectedRevision: item.revision,
      mutants: [{ id: "m1", text: "Check never runs.", contradictsClaim: true, killed: true }],
      expectedBatchSize: 1,
      evaluatorBatch: [{ pairId: "m1", probability: 0.9 }],
    };
    const evaluated = (await fixture.sdk.call(IngestionOperations.evaluate, evalInput)).result;
    const evalReplayed = (await fixture.sdk.call(IngestionOperations.evaluate, evalInput)).result;
    const evalConflict = await codeOf(
      fixture.sdk.call(IngestionOperations.evaluate, { ...evalInput, expectedRevision: 99 }),
    );
    const evalDigestConflict = await codeOf(
      fixture.sdk.call(IngestionOperations.evaluate, {
        ...evalInput,
        expectedBatchSize: 2,
      }),
    );
    const pubKey = crypto.randomUUID();
    const pubInput = {
      requestKey: pubKey,
      id: item.id,
      expectedRevision: evaluated.revision,
      currentPolicyRevision: 1,
    };
    const pub = (await fixture.sdk.call(IngestionOperations.publish, pubInput)).result;
    const pubReplayed = (await fixture.sdk.call(IngestionOperations.publish, pubInput)).result;
    const bridged = (
      await fixture.sdk.call(IngestionOperations.corroborate, {
        requestKey: crypto.randomUUID(),
        id: item.id,
        expectedRevision: pub.revision,
        additionalSources: [sourceItem(src3, "origin-a", "d-b", "Merged mirror.")],
      })
    ).result;
    const corrKey = crypto.randomUUID();
    const corrInput = {
      requestKey: corrKey,
      id: item.id,
      expectedRevision: bridged.revision,
      additionalSources: [],
      contradictingReview: true,
    };
    const contradicted = (await fixture.sdk.call(IngestionOperations.corroborate, corrInput))
      .result;
    const corrReplayed = (await fixture.sdk.call(IngestionOperations.corroborate, corrInput))
      .result;
    const corrStale = await codeOf(
      fixture.sdk.call(IngestionOperations.corroborate, {
        requestKey: crypto.randomUUID(),
        id: item.id,
        expectedRevision: 1,
        additionalSources: [],
      }),
    );
    const missingRead = await codeOf(
      fixture.sdk.call(IngestionOperations.read, { id: crypto.randomUUID() }),
    );
    return {
      evalReplayedSame: evalReplayed.revision === evaluated.revision,
      evalConflict,
      evalDigestConflict,
      pubReplayedSame: pubReplayed.revision === pub.revision,
      bridgedState: bridged.state,
      bridgedGroups: bridged.corroboration?.eligibleGroups,
      contradictedState: contradicted.state,
      corrReplayedSame: corrReplayed.revision === contradicted.revision,
      corrStale,
      missingRead,
    };
  });
}

export async function calibrationLifecycleJourney() {
  return usingDelivery(async (fixture) => {
    const saveKey = crypto.randomUUID();
    const cases = [
      { id: "c1", expected: true, provenance: "audit-1" },
      { id: "c2", expected: false, provenance: "audit-2" },
      { id: "c3", expected: true, provenance: "audit-3" },
      { id: "c4", expected: false, provenance: "audit-4" },
    ];
    const saveArgs = {
      requestKey: saveKey,
      domain: "release-claims",
      evaluatorVersion: "eval-v1",
      maxFalseAcceptance: 0.05,
      maxFalseRejection: 0.25,
      minCoverage: 0.75,
      cases,
      exposedCaseIds: ["c4"],
    };
    const createdReply = await fixture.client.callTool({
      name: "calibration_dataset",
      arguments: saveArgs,
    });
    const dataset = CalibrationResultSchema.parse(createdReply.structuredContent).result;
    const saveReplayed = (await fixture.sdk.call(CalibrationOperations.datasetSave, saveArgs))
      .result;
    const rev = async () =>
      (await fixture.sdk.call(CalibrationOperations.read, { id: dataset.id })).result.revision;
    const unmeasuredGate = await codeOf(
      fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: dataset.revision,
        targetDomain: "release-claims",
        evaluatorVersion: "eval-v1",
        requestedMode: GateMode.automatic,
      }),
    );
    const contaminatedEval = (
      await fixture.sdk.call(CalibrationOperations.evaluate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: await rev(),
        evaluatorVersion: "eval-v1",
        predictions: [
          { caseId: "c1", predicted: PredictionLabel.accept },
          { caseId: "c2", predicted: PredictionLabel.reject },
          { caseId: "c3", predicted: PredictionLabel.abstain },
          { caseId: "c4", predicted: PredictionLabel.reject },
        ],
      })
    ).result;
    const contaminatedGate = await codeOf(
      fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: contaminatedEval.revision,
        targetDomain: "release-claims",
        evaluatorVersion: "eval-v1",
        requestedMode: GateMode.automatic,
      }),
    );
    const cleanEvalKey = crypto.randomUUID();
    const cleanEvalInput = {
      requestKey: cleanEvalKey,
      id: dataset.id,
      expectedRevision: await rev(),
      evaluatorVersion: "eval-v1",
      predictions: [
        { caseId: "c1", predicted: PredictionLabel.accept },
        { caseId: "c2", predicted: PredictionLabel.reject },
        { caseId: "c3", predicted: PredictionLabel.accept },
      ],
    };
    const cleanEval = (await fixture.sdk.call(CalibrationOperations.evaluate, cleanEvalInput))
      .result;
    const cleanEvalReplay = (await fixture.sdk.call(CalibrationOperations.evaluate, cleanEvalInput))
      .result;
    const wrongDomain = await codeOf(
      fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: cleanEval.revision,
        targetDomain: "other-domain",
        evaluatorVersion: "eval-v1",
        requestedMode: GateMode.automatic,
      }),
    );
    const autoKey = crypto.randomUUID();
    const autoInput = {
      requestKey: autoKey,
      id: dataset.id,
      expectedRevision: cleanEval.revision,
      targetDomain: "release-claims",
      evaluatorVersion: "eval-v1",
      requestedMode: GateMode.automatic,
    };
    const autoEnabled = (await fixture.sdk.call(CalibrationOperations.policyUpdate, autoInput))
      .result;
    const autoReplay = (await fixture.sdk.call(CalibrationOperations.policyUpdate, autoInput))
      .result;
    const driftDemoted = (
      await fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: autoEnabled.revision,
        targetDomain: "release-claims",
        evaluatorVersion: "eval-v1",
        requestedMode: GateMode.advisory,
        observedErrorRate: 0.2,
      })
    ).result;
    const changedEvalBlocked = await codeOf(
      fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: driftDemoted.revision,
        targetDomain: "release-claims",
        evaluatorVersion: "eval-v2",
        requestedMode: GateMode.automatic,
      }),
    );
    const silentLabelBlocked = await codeOf(
      fixture.sdk.call(CalibrationOperations.datasetSave, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: await rev(),
        domain: "release-claims",
        evaluatorVersion: "eval-v2",
        maxFalseAcceptance: 0.05,
        maxFalseRejection: 0.25,
        minCoverage: 0.75,
        cases: [{ id: "c1", expected: false, provenance: "audit-1" }, ...cases.slice(1)],
        exposedCaseIds: ["c4"],
      }),
    );
    const adjudicated = (
      await fixture.sdk.call(CalibrationOperations.datasetSave, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: await rev(),
        domain: "release-claims",
        evaluatorVersion: "eval-v2",
        maxFalseAcceptance: 0.05,
        maxFalseRejection: 0.25,
        minCoverage: 0.75,
        cases: [{ id: "c1", expected: false, provenance: "audit-1" }, ...cases.slice(1)],
        exposedCaseIds: ["c4"],
        adjudicationReason: "Reviewed incident evidence",
      })
    ).result;
    const readBack = (await fixture.sdk.call(CalibrationOperations.read, { id: dataset.id }))
      .result;
    const listed = (await fixture.sdk.call(CalibrationOperations.list, {})).result;
    return {
      initialMode: dataset.gateMode,
      saveReplayedSame: saveReplayed.id === dataset.id,
      unmeasuredGate,
      contaminated: contaminatedEval.reports[0]?.contaminated,
      contaminatedPassed: contaminatedEval.reports[0]?.passedPolicy,
      contaminatedGate,
      cleanPassed: cleanEval.reports[1]?.passedPolicy,
      cleanEvalReplaySame: cleanEvalReplay.revision === cleanEval.revision,
      wrongDomain,
      autoMode: autoEnabled.gateMode,
      autoReplaySame: autoReplay.revision === autoEnabled.revision,
      driftMode: driftDemoted.gateMode,
      driftRecalibration: driftDemoted.recalibrationRequired,
      changedEvalBlocked,
      silentLabelBlocked,
      adjudicationCount: adjudicated.adjudications.length,
      readMatches: readBack.revision === adjudicated.revision,
      listedCount: listed.length,
    };
  });
}

export async function calibrationErrorGuards() {
  return usingDelivery(async (fixture) => {
    const dataset = (
      await fixture.sdk.call(CalibrationOperations.datasetSave, {
        requestKey: crypto.randomUUID(),
        domain: "guard-domain",
        evaluatorVersion: "v1",
        maxFalseAcceptance: 0.1,
        maxFalseRejection: 0.1,
        minCoverage: 0.5,
        cases: [
          { id: "k1", expected: true, provenance: "p1" },
          { id: "k2", expected: false, provenance: "p2" },
        ],
      })
    ).result;
    const unknownCase = await codeOf(
      fixture.sdk.call(CalibrationOperations.evaluate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: dataset.revision,
        evaluatorVersion: "v1",
        predictions: [{ caseId: "missing", predicted: PredictionLabel.accept }],
      }),
    );
    const badRates = (
      await fixture.sdk.call(CalibrationOperations.evaluate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: dataset.revision,
        evaluatorVersion: "v1",
        predictions: [
          { caseId: "k1", predicted: PredictionLabel.reject },
          { caseId: "k2", predicted: PredictionLabel.accept },
        ],
      })
    ).result;
    const staleEval = await codeOf(
      fixture.sdk.call(CalibrationOperations.evaluate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: 1,
        evaluatorVersion: "v1",
        predictions: [{ caseId: "k1", predicted: PredictionLabel.accept }],
      }),
    );
    const stalePolicy = await codeOf(
      fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: 1,
        targetDomain: "guard-domain",
        evaluatorVersion: "v1",
        requestedMode: GateMode.advisory,
      }),
    );
    const noChangeSave = (
      await fixture.sdk.call(CalibrationOperations.datasetSave, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: badRates.revision,
        domain: "guard-domain",
        evaluatorVersion: "v1",
        maxFalseAcceptance: 0.1,
        maxFalseRejection: 0.1,
        minCoverage: 0.5,
        cases: [
          { id: "k1", expected: true, provenance: "p1" },
          { id: "k2", expected: false, provenance: "p2" },
        ],
      })
    ).result;
    const staleSave = await codeOf(
      fixture.sdk.call(CalibrationOperations.datasetSave, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: 1,
        domain: "guard-domain",
        evaluatorVersion: "v1",
        maxFalseAcceptance: 0.1,
        maxFalseRejection: 0.1,
        minCoverage: 0.5,
        cases: [{ id: "k1", expected: true, provenance: "p1" }],
      }),
    );
    const missingRead = await codeOf(
      fixture.sdk.call(CalibrationOperations.read, { id: crypto.randomUUID() }),
    );
    const replayKey = crypto.randomUUID();
    await fixture.sdk.call(CalibrationOperations.policyUpdate, {
      requestKey: replayKey,
      id: dataset.id,
      expectedRevision: noChangeSave.revision,
      targetDomain: "guard-domain",
      evaluatorVersion: "v2",
      requestedMode: GateMode.advisory,
    });
    const replayConflict = await codeOf(
      fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: replayKey,
        id: dataset.id,
        expectedRevision: noChangeSave.revision,
        targetDomain: "guard-domain",
        evaluatorVersion: "v3",
        requestedMode: GateMode.advisory,
      }),
    );
    return {
      unknownCase,
      falseAcceptRate: badRates.reports[0]?.falseAcceptanceRate,
      falseRejectRate: badRates.reports[0]?.falseRejectionRate,
      staleEval,
      stalePolicy,
      noChangeRev: noChangeSave.revision,
      staleSave,
      missingRead,
      replayConflict,
    };
  });
}

export async function steeringLifecycleJourney() {
  return usingDelivery(async (fixture) => {
    const openKey = crypto.randomUUID();
    const openArgs = {
      requestKey: openKey,
      title: "Release stabilization swarm",
      objective: "Verify all v2 endpoints",
      participants: [fixture.peer.identityId],
      planSteps: ["Verify auth", "Verify storage"],
    };
    const openReply = await fixture.client.callTool({
      name: "steering_open",
      arguments: openArgs,
    });
    const session = SteeringResultSchema.parse(openReply.structuredContent).result;
    const openReplay = (await fixture.sdk.call(SteeringOperations.open, openArgs)).result;
    const outsiderDirect = await codeOf(
      fixture.outsiderSdk.call(SteeringOperations.direct, {
        requestKey: crypto.randomUUID(),
        id: session.id,
        expectedRevision: session.revision,
        kind: DirectiveKind.redirect,
        reason: "Unauthorized steer",
        nextSteps: ["Skip checks"],
      }),
    );
    const outsiderInspect = await codeOf(
      fixture.outsiderSdk.call(SteeringOperations.inspect, { id: session.id }),
    );
    const redirectKey = crypto.randomUUID();
    const redirectArgs = {
      requestKey: redirectKey,
      id: session.id,
      expectedRevision: session.revision,
      kind: DirectiveKind.redirect,
      reason: "Focus on falsification first",
      nextSteps: ["Verify falsification", "Verify storage"],
    };
    const redirected = (await fixture.peerSdk.call(SteeringOperations.direct, redirectArgs)).result;
    const redirectReplay = (await fixture.peerSdk.call(SteeringOperations.direct, redirectArgs))
      .result;
    const competingDirect = await codeOf(
      fixture.sdk.call(SteeringOperations.direct, {
        requestKey: crypto.randomUUID(),
        id: session.id,
        expectedRevision: session.revision,
        kind: DirectiveKind.pause,
        reason: "Stale competing directive",
      }),
    );
    const recalibrated = (
      await fixture.sdk.call(SteeringOperations.direct, {
        requestKey: crypto.randomUUID(),
        id: session.id,
        expectedRevision: redirected.revision,
        kind: DirectiveKind.recalibrate,
        reason: "New security requirement added",
        revisedObjective: "Verify v2 endpoints and audit trail",
        executorDisconnected: true,
        externalEffectUncertain: true,
      })
    ).result;
    const directiveId = recalibrated.directives[1]?.id ?? "";
    const staleAttemptAck = await codeOf(
      fixture.peerSdk.call(SteeringOperations.ack, {
        requestKey: crypto.randomUUID(),
        id: session.id,
        expectedRevision: recalibrated.revision,
        directiveId,
        attemptRevision: 1,
        apply: false,
      }),
    );
    const ackedKey = crypto.randomUUID();
    const ackedArgs = {
      requestKey: ackedKey,
      id: session.id,
      expectedRevision: recalibrated.revision,
      directiveId,
      attemptRevision: recalibrated.activeAttemptRevision,
      apply: false,
    };
    const acked = (await fixture.peerSdk.call(SteeringOperations.ack, ackedArgs)).result;
    const ackReplay = (await fixture.peerSdk.call(SteeringOperations.ack, ackedArgs)).result;
    const applied = (
      await fixture.peerSdk.call(SteeringOperations.ack, {
        requestKey: crypto.randomUUID(),
        id: session.id,
        expectedRevision: acked.revision,
        directiveId,
        attemptRevision: acked.activeAttemptRevision,
        apply: true,
      })
    ).result;
    const doubleApply = await codeOf(
      fixture.peerSdk.call(SteeringOperations.ack, {
        requestKey: crypto.randomUUID(),
        id: session.id,
        expectedRevision: applied.revision,
        directiveId,
        attemptRevision: applied.activeAttemptRevision,
        apply: true,
      }),
    );
    const inspected = (await fixture.sdk.call(SteeringOperations.inspect, { id: session.id }))
      .result;
    const listed = (await fixture.sdk.call(SteeringOperations.list, {})).result;
    const missingInspect = await codeOf(
      fixture.sdk.call(SteeringOperations.inspect, { id: crypto.randomUUID() }),
    );
    const digestConflict = await codeOf(
      fixture.sdk.call(SteeringOperations.open, { ...openArgs, title: "Changed title" }),
    );
    return {
      openReplaySame: openReplay.id === session.id,
      outsiderDirect,
      outsiderInspect,
      redirectReplaySame: redirectReplay.revision === redirected.revision,
      competingDirect,
      agreementRevision: recalibrated.agreementRevision,
      approvalsStale: recalibrated.approvalsStale,
      uncertainEffects: recalibrated.uncertainEffects,
      directiveCountPreserved: inspected.directives.length,
      staleAttemptAck,
      ackReplaySame: ackReplay.revision === acked.revision,
      finalDirectiveState: applied.directives[1]?.state,
      doubleApply,
      listedCount: listed.length,
      missingInspect,
      digestConflict,
    };
  });
}

export async function intelligenceDashboardJourney() {
  return usingDelivery(async (fixture) => {
    const ingCreate = await postForm(fixture.server.url, IngestionOperations.submit, {
      requestKey: crypto.randomUUID(),
      claim: "All releases require independent review.",
      origin: "release-policy",
      excerpt: "All releases require independent review.",
    });
    const ingLocation = ingCreate.headers.get("location") ?? "";
    const ingPage = await fetch(new URL(ingLocation, fixture.server.url));
    const ingHtml = await ingPage.text();
    const ingListPage = await fetch(new URL("/dashboard?view=ingestion", fixture.server.url));
    const ingListHtml = await ingListPage.text();

    const steerCreate = await postForm(fixture.server.url, SteeringOperations.open, {
      requestKey: crypto.randomUUID(),
      title: "Live steering board",
      objective: "Coordinate independent review",
      planSteps: "Plan\nVerify",
    });
    const steerLocation = steerCreate.headers.get("location") ?? "";
    const steerPage = await fetch(new URL(steerLocation, fixture.server.url));
    const steerHtml = await steerPage.text();
    const steerListPage = await fetch(new URL("/dashboard?view=steering", fixture.server.url));
    const steerListHtml = await steerListPage.text();
    const steerId = new URL(steerLocation, fixture.server.url).searchParams.get("id") ?? "";
    const current = (await fixture.sdk.call(SteeringOperations.inspect, { id: steerId })).result;
    await fixture.sdk.call(SteeringOperations.direct, {
      requestKey: crypto.randomUUID(),
      id: steerId,
      expectedRevision: current.revision,
      kind: DirectiveKind.recalibrate,
      reason: "Stale approval check",
    });
    const steerStalePage = await fetch(new URL(steerLocation, fixture.server.url));
    const steerStaleHtml = await steerStalePage.text();

    return {
      ingStatus: ingCreate.status,
      ingShown: ingHtml.includes("All releases require independent review."),
      ingListOk: ingListPage.ok && ingListHtml.includes("Source-grounded ingestion"),
      steerStatus: steerCreate.status,
      steerShown: steerHtml.includes("Live steering board") && steerHtml.includes("trusted"),
      steerStaleShown: steerStaleHtml.includes("stale"),
      steerListOk: steerListPage.ok && steerListHtml.includes("Live steering"),
    };
  });
}
