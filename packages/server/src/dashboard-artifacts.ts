import {
  ArtifactDashboard,
  ArtifactOperations,
  DashboardSettings,
  ErrorCode,
  KnowledgeScope,
  ProjectOperations,
  TextSymbol,
} from "@titan/constants";
import {
  artifactFacts,
  artifactPanel,
  artifactRootEditor,
  artifactRootRow,
  artifactRow,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  ArtifactListResultSchema,
  ArtifactResultSchema,
  ArtifactRevisionResultSchema,
  ArtifactRootDashboardFormSchema,
  ArtifactRootResultSchema,
  ArtifactRootsResultSchema,
  type DashboardQuery,
  type Identity,
  type OperationDefinition,
  ProjectSelectionResultSchema,
} from "@titan/types";
import { findOperation as find, invoke } from "./registry.ts";

export async function artifactsPage(
  query: DashboardQuery,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const roots = ArtifactRootsResultSchema.parse(
    await invoke(
      find(registry, ArtifactOperations.roots),
      identity,
      { after: query.rootAfter },
      telemetry,
    ),
  ).result;
  const files = ArtifactListResultSchema.parse(
    await invoke(
      find(registry, ArtifactOperations.list),
      identity,
      { after: query.after, search: query.search },
      telemetry,
    ),
  ).result;
  const selection = ProjectSelectionResultSchema.parse(
    await invoke(find(registry, ProjectOperations.selection), identity, {}, telemetry),
  ).result;
  return artifactPanel(
    roots.map((root) => artifactRootRow(root.id, root.scope, root.active)).join(TextSymbol.Empty),
    files
      .map((file) => artifactRow(file.id, file.name, file.mediaType, file.state))
      .join(TextSymbol.Empty),
    await selectedArtifact(query, registry, identity, telemetry),
    artifactRootEditor(selection.projectId ? KnowledgeScope.project : KnowledgeScope.user),
    roots.at(-1)?.id,
    files.at(-1)?.id,
    query.search,
  );
}

async function selectedArtifact(
  query: DashboardQuery,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  if (query.rootId) {
    const root = ArtifactRootResultSchema.parse(
      await invoke(
        find(registry, ArtifactOperations.root),
        identity,
        { id: query.rootId },
        telemetry,
      ),
    ).result;
    return artifactFacts(root.id, JSON.stringify(root, null, DashboardSettings.indent));
  }
  if (!query.id) return TextSymbol.Empty;
  const artifact = ArtifactResultSchema.parse(
    await invoke(find(registry, ArtifactOperations.read), identity, { id: query.id }, telemetry),
  ).result;
  const revision = query.revision ?? artifact.revision;
  if (revision === null)
    return artifactFacts(
      artifact.name,
      JSON.stringify(artifact, null, DashboardSettings.indent),
      artifact.id,
    );
  const facts = ArtifactRevisionResultSchema.parse(
    await invoke(
      find(registry, ArtifactOperations.revision),
      identity,
      { id: query.id, revision },
      telemetry,
    ),
  ).result;
  return artifactFacts(
    artifact.name,
    JSON.stringify({ artifact, revision: facts }, null, DashboardSettings.indent),
    artifact.id,
    revision,
  );
}

export async function artifactsSubmit(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  if (new Set(form.keys()).size !== [...form].length) throw new Error(ErrorCode.invalid);
  const input = ArtifactRootDashboardFormSchema.parse(Object.fromEntries(form));
  const selection = ProjectSelectionResultSchema.parse(
    await invoke(find(registry, ProjectOperations.selection), identity, {}, telemetry),
  ).result;
  const root = ArtifactRootResultSchema.parse(
    await invoke(
      find(registry, ArtifactOperations.registerRoot),
      identity,
      {
        ...input,
        ownerId: identity.identityId,
        projectId: selection.projectId,
        scope: selection.projectId ? KnowledgeScope.project : KnowledgeScope.user,
      },
      telemetry,
    ),
  ).result;
  return ArtifactDashboard.href + ArtifactDashboard.root + root.id;
}
