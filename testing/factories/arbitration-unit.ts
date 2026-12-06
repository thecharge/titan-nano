import { admitChallenger, admitStepAcceptance, checkWorkflow } from "@titan/catalog";
import { ChallengeVerdict } from "@titan/constants";
import type {
  ArbitrationCheck,
  ChallengerAdmission,
  PinnedReference,
  RunChallengeRecord,
} from "@titan/types";

const builderId = "11111111-1111-4111-8111-111111111111";
const challengerId = "22222222-2222-4222-8222-222222222222";
const thirdActorId = "33333333-3333-4333-8333-333333333333";
const builderPersonaId = "44444444-4444-4444-8444-444444444444";
const challengerPersonaId = "55555555-5555-4555-8555-555555555555";
const otherPersonaId = "66666666-6666-4666-8666-666666666666";
const skillId = "77777777-7777-4777-8777-777777777777";
const candidateDigest = "a".repeat(64);
const staleDigest = "b".repeat(64);

function admissionCase(name: string, input: ChallengerAdmission, expected: boolean) {
  return { name, input, expected };
}

export const challengerAdmissionCases = [
  admissionCase(
    "independent-unpinned",
    {
      callerId: challengerId,
      builderId,
      builders: [builderId],
      builderPersonaId,
      challengerPersona: null,
      requiredChallengers: [],
    },
    true,
  ),
  admissionCase(
    "independent-pinned",
    {
      callerId: challengerId,
      builderId,
      builders: [builderId],
      builderPersonaId,
      challengerPersona: { id: challengerPersonaId, revision: 1 },
      requiredChallengers: [{ id: challengerPersonaId, revision: 1 }],
    },
    true,
  ),
  admissionCase(
    "direct-self-challenge",
    {
      callerId: builderId,
      builderId,
      builders: [],
      builderPersonaId,
      challengerPersona: { id: challengerPersonaId, revision: 1 },
      requiredChallengers: [{ id: challengerPersonaId, revision: 1 }],
    },
    false,
  ),
  admissionCase(
    "prior-builder-exposure",
    {
      callerId: thirdActorId,
      builderId,
      builders: [thirdActorId, builderId],
      builderPersonaId,
      challengerPersona: { id: challengerPersonaId, revision: 1 },
      requiredChallengers: [],
    },
    false,
  ),
  admissionCase(
    "same-persona-self-falsification",
    {
      callerId: challengerId,
      builderId,
      builders: [builderId],
      builderPersonaId,
      challengerPersona: { id: builderPersonaId, revision: 1 },
      requiredChallengers: [],
    },
    false,
  ),
  admissionCase(
    "missing-required-challenger-persona",
    {
      callerId: challengerId,
      builderId,
      builders: [builderId],
      builderPersonaId,
      challengerPersona: null,
      requiredChallengers: [{ id: challengerPersonaId, revision: 1 }],
    },
    false,
  ),
  admissionCase(
    "wrong-required-challenger-revision",
    {
      callerId: challengerId,
      builderId,
      builders: [builderId],
      builderPersonaId,
      challengerPersona: { id: challengerPersonaId, revision: 2 },
      requiredChallengers: [{ id: challengerPersonaId, revision: 1 }],
    },
    false,
  ),
];

function challengeRecord(
  actorId: string,
  passed: boolean,
  digest: string,
  persona: PinnedReference | null,
): RunChallengeRecord {
  return {
    id: crypto.randomUUID(),
    candidateDigest: digest,
    verdict: passed ? ChallengeVerdict.passed : ChallengeVerdict.refuted,
    actorId,
    persona,
    command: "bun test",
    evidence: "Observed test output.",
    counterexample: passed ? null : "Expected 200, got 500.",
    time: 1000,
    round: 1,
  };
}

function acceptanceCase(name: string, input: ArbitrationCheck, expected: boolean) {
  return { name, input, expected };
}

export const stepAcceptanceCases = [
  acceptanceCase(
    "single-independent-pass",
    {
      candidateDigest,
      builderId,
      builders: [builderId],
      requiredChallengers: [],
      challenges: [challengeRecord(challengerId, true, candidateDigest, null)],
    },
    true,
  ),
  acceptanceCase(
    "pinned-challenger-pass",
    {
      candidateDigest,
      builderId,
      builders: [builderId],
      requiredChallengers: [{ id: challengerPersonaId, revision: 1 }],
      challenges: [
        challengeRecord(challengerId, true, candidateDigest, {
          id: challengerPersonaId,
          revision: 1,
        }),
      ],
    },
    true,
  ),
  acceptanceCase(
    "missing-digest",
    {
      candidateDigest: null,
      builderId,
      builders: [builderId],
      requiredChallengers: [],
      challenges: [challengeRecord(challengerId, true, candidateDigest, null)],
    },
    false,
  ),
  acceptanceCase(
    "stale-digest-only",
    {
      candidateDigest,
      builderId,
      builders: [builderId],
      requiredChallengers: [],
      challenges: [challengeRecord(challengerId, true, staleDigest, null)],
    },
    false,
  ),
  acceptanceCase(
    "unresolved-refutation-blocks-majority",
    {
      candidateDigest,
      builderId,
      builders: [builderId],
      requiredChallengers: [],
      challenges: [
        challengeRecord(challengerId, true, candidateDigest, null),
        challengeRecord(thirdActorId, false, candidateDigest, null),
      ],
    },
    false,
  ),
  acceptanceCase(
    "builder-self-pass-ignored",
    {
      candidateDigest,
      builderId,
      builders: [builderId],
      requiredChallengers: [],
      challenges: [challengeRecord(builderId, true, candidateDigest, null)],
    },
    false,
  ),
  acceptanceCase(
    "missing-second-pinned-challenger",
    {
      candidateDigest,
      builderId,
      builders: [builderId],
      requiredChallengers: [
        { id: challengerPersonaId, revision: 1 },
        { id: otherPersonaId, revision: 1 },
      ],
      challenges: [
        challengeRecord(challengerId, true, candidateDigest, {
          id: challengerPersonaId,
          revision: 1,
        }),
      ],
    },
    false,
  ),
];

export const workflowChallengerCases = [
  {
    name: "distinct-challenger",
    challengers: [{ id: challengerPersonaId, revision: 1 }],
    valid: true,
  },
  {
    name: "two-distinct-challengers",
    challengers: [
      { id: challengerPersonaId, revision: 1 },
      { id: otherPersonaId, revision: 1 },
    ],
    valid: true,
  },
  {
    name: "self-challenger-rejected",
    challengers: [{ id: builderPersonaId, revision: 1 }],
    valid: false,
  },
  {
    name: "duplicate-challenger-rejected",
    challengers: [
      { id: challengerPersonaId, revision: 1 },
      { id: challengerPersonaId, revision: 2 },
    ],
    valid: false,
  },
] as const;

export function runChallengerAdmission(input: ChallengerAdmission) {
  return admitChallenger({
    ...input,
    builders: [...input.builders],
    requiredChallengers: [...input.requiredChallengers],
  });
}

export function runStepAcceptance(input: ArbitrationCheck) {
  return admitStepAcceptance({
    ...input,
    builders: [...input.builders],
    requiredChallengers: [...input.requiredChallengers],
    challenges: [...input.challenges],
  });
}

export function checkWorkflowChallengers(challengers: readonly PinnedReference[]) {
  try {
    checkWorkflow({
      kind: "workflow",
      title: "Checked workflow",
      steps: [
        {
          key: "build",
          skill: { id: skillId, revision: 1 },
          persona: { id: builderPersonaId, revision: 1 },
          after: [],
          challengers: [...challengers],
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
