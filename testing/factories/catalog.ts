import { verificationDatabaseUrl } from "@titan/config";
import { CatalogKind, KnowledgeScope, TrustState } from "@titan/constants";
import type { CatalogContent, Identity, Workflow } from "@titan/types";

const owner: Identity = {
  workspaceId: "10000000-0000-4000-8000-000000000001",
  identityId: "10000000-0000-4000-8000-000000000002",
};
export const skillId = "10000000-0000-4000-8000-000000000003";

export function skill(): CatalogContent {
  return {
    kind: CatalogKind.skill,
    title: "Review",
    instructions: "Read the test results.",
    dependencies: [],
  };
}

function persona(): CatalogContent {
  return {
    kind: CatalogKind.persona,
    title: "Reviewer",
    objective: "Challenge the claim.",
    skills: [],
  };
}

export function knowledge(): CatalogContent {
  return {
    kind: CatalogKind.knowledge,
    title: "Deadline",
    claim: "Rotate keys within 30 days.",
    scope: KnowledgeScope.user,
    ownerId: owner.identityId,
    projectId: null,
    sources: [],
    trust: TrustState.unassessed,
  };
}

function workflow(after: string[] = []): Workflow {
  return {
    kind: CatalogKind.workflow,
    title: "Review workflow",
    steps: [{ key: "review", skill: { id: skillId, revision: 1 }, persona: null, after }],
  };
}

export const validContents = [skill(), persona(), knowledge(), workflow()];
export const invalidContents = [
  { ...skill(), instructions: "" },
  { ...persona(), extra: true },
  { ...knowledge(), trust: "accepted" },
  { ...workflow(), steps: [{ key: "bad key" }] },
];
export const validWorkflows = [workflow(), { ...workflow(), steps: [] }];
export const invalidWorkflows = [workflow(["review"]), workflow(["missing"])];

export const FixtureDatabase = {
  url: verificationDatabaseUrl(),
  workspace: "INSERT INTO titan_workspace(id,name) VALUES ($1,'Test workspace')",
  membership: "INSERT INTO titan_membership(workspace_id,identity_id,role) VALUES ($1,$2,$3)",
  revoke: "UPDATE titan_membership SET active=false WHERE workspace_id=$1 AND identity_id=$2",
  permissions:
    "UPDATE titan_membership SET active=$3,role=$4 WHERE workspace_id=$1 AND identity_id=$2",
  countEvents: "SELECT count(*)::integer AS count FROM titan_event WHERE workspace_id=$1",
  telemetry: "SELECT payload FROM titan_telemetry WHERE workspace_id=$1 AND signal=$2",
  telemetryPrivate:
    "SELECT count(*)::integer AS count FROM titan_telemetry WHERE workspace_id=$1 AND strpos(payload::text,$2)>0",
} as const;

export function newOwner(): Identity {
  return { workspaceId: crypto.randomUUID(), identityId: crypto.randomUUID() };
}
