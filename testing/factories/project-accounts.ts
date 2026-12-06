import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { TitanClient } from "@titan/sdk";
import {
  CatalogListResultSchema,
  EventResultSchema,
  type OperationKey,
  OperationSchemas,
  ProjectContextsResultSchema,
  ProjectPeopleResultSchema,
  ProjectResultSchema,
  ProjectsResultSchema,
} from "@titan/types";
import { requiredMember, withAccounts } from "./auth.ts";
import { projectChange, projectRequest } from "./projects.ts";

async function signedProjectCall(
  base: URL,
  token: string,
  contextId: string,
  transport: string,
  operation: OperationKey,
  input: unknown,
) {
  const parameters = OperationSchemas[operation].input.parse(input);
  if (transport === "sdk")
    return new TitanClient({ origin: base.origin, token, contextId }).call(operation, parameters);
  const headers = {
    authorization: `Bearer ${token}`,
    "content-type": "application/json",
    "x-titan-context": contextId,
  };
  if (transport === "api") {
    const response = await fetch(new URL(`/api/v1/${operation}`, base), {
      method: "POST",
      headers,
      body: JSON.stringify(parameters),
    });
    if (!response.ok) throw new Error(`Project request refused: ${response.status}`);
    return OperationSchemas[operation].output.parse(await response.json());
  }
  const client = new Client({ name: "signed-project-member", version: "1" });
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL("/mcp", base), { requestInit: { headers } }),
    );
    const response = await client.callTool({
      name: OperationSchemas[operation].toolName,
      arguments: parameters,
    });
    if (response.isError) throw new Error("Project request refused by MCP.");
    return OperationSchemas[operation].output.parse(response.structuredContent);
  } finally {
    await client.close();
  }
}

export async function signedProjectJourney(transport: string, role: string) {
  return withAccounts(async (catalog, owner, base, issuer, members) => {
    const member = requiredMember(members, role);
    const first = await catalog.projects.create(owner, projectRequest("Shared release"));
    const project = await catalog.projects.update(owner, {
      ...projectChange(first),
      members: [...first.members, { identityId: member.identityId, role }],
    });
    const contextId = crypto.randomUUID();
    const ownerToken = await issuer.sign();
    const memberToken = await issuer.sign(`${role}-account`);
    const ownerClient = new TitanClient({ origin: base.origin, token: ownerToken, contextId });
    const memberClient = new TitanClient({ origin: base.origin, token: memberToken, contextId });
    await ownerClient.call("projects.select", {
      projectId: project.id,
      expectedRevision: 0,
      requestKey: "owner-select",
    });
    const initial = await memberClient.call("projects.selection", {});
    await signedProjectCall(base, memberToken, contextId, transport, "projects.select", {
      projectId: project.id,
      expectedRevision: 0,
      requestKey: "member-select",
    });
    const created = await ownerClient.call("catalog.create", {
      requestKey: "shared-skill",
      content: {
        kind: "skill",
        title: "Shared release checks",
        instructions: "Check the release.",
        dependencies: [],
        access: { projectId: project.id, readers: [], readerProjects: [project.id] },
      },
    });
    const item = await signedProjectCall(base, memberToken, contextId, transport, "catalog.get", {
      id: created.result.id,
    });
    const read = ProjectResultSchema.parse(
      await signedProjectCall(base, memberToken, contextId, transport, "projects.read", {
        id: project.id,
      }),
    ).result;
    const outsider = new TitanClient({
      origin: base.origin,
      token: await issuer.sign(role === "reader" ? "editor-account" : "reader-account"),
      contextId,
    });
    const outsiderProjects = await outsider.call("projects.list", {});
    const people = ProjectPeopleResultSchema.parse(
      await signedProjectCall(base, memberToken, contextId, transport, "projects.people", {
        id: project.id,
      }),
    ).result;
    const outsiderPeopleDenied = await outsider.call("projects.people", { id: project.id }).then(
      () => false,
      () => true,
    );
    await catalog.projects.update(owner, { ...projectChange(project), members: first.members });
    const revokedProjects = ProjectsResultSchema.parse(
      await signedProjectCall(base, memberToken, contextId, transport, "projects.list", {}),
    );
    const revokedItems = CatalogListResultSchema.parse(
      await signedProjectCall(base, memberToken, contextId, transport, "catalog.list", {}),
    );
    const revokedEvents = EventResultSchema.parse(
      await signedProjectCall(base, memberToken, contextId, transport, "projects.events", {
        topic: "projects",
      }),
    );
    const removedPeopleDenied = await signedProjectCall(
      base,
      memberToken,
      contextId,
      transport,
      "projects.people",
      { id: project.id },
    ).then(
      () => false,
      () => true,
    );
    const released = await memberClient.call("projects.release", {
      expectedRevision: 1,
      requestKey: "member-release",
    });
    const history = ProjectContextsResultSchema.parse(
      await signedProjectCall(base, memberToken, contextId, transport, "projects.contextHistory", {
        contextId,
      }),
    ).result;
    const outsiderHistory = await outsider.call("projects.contextHistory", { contextId });
    return {
      people,
      outsiderPeopleDenied,
      removedPeopleDenied,
      initialPrivate: initial.result.projectId === null && initial.result.revision === 0,
      item,
      itemId: created.result.id,
      project: read.id === project.id,
      outsiderProjects: outsiderProjects.result,
      revokedProjects: revokedProjects.result,
      revokedItems: revokedItems.result,
      revokedEvents: revokedEvents.result.events,
      contextId,
      memberId: member.identityId,
      history: history.map((record) => record.revision),
      outsiderHistory: outsiderHistory.result,
      released: !released.result.active,
    };
  });
}
