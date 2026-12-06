import {
  ExtensionOperations,
  ExtensionProvider,
  FederationLinkState,
  FederationMode,
  FederationOperations,
  GraphVisibility,
} from "@titan/constants";
import { ExtensionResultSchema, FederationNodeResultSchema } from "@titan/types";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

export async function extensionsLifecycleJourney() {
  return usingDelivery(async (fixture) => {
    const incompatibleApi = await codeOf(
      fixture.sdk.call(ExtensionOperations.install, {
        requestKey: crypto.randomUUID(),
        namespace: "bad_api",
        version: "1.0.0",
        coreApiVersion: 99,
      }),
    );
    const forbiddenCap = await codeOf(
      fixture.sdk.call(ExtensionOperations.install, {
        requestKey: crypto.randomUUID(),
        namespace: "escape_ext",
        version: "1.0.0",
        coreApiVersion: 1,
        capabilities: ["host_docker_socket"],
      }),
    );
    const missingDep = await codeOf(
      fixture.sdk.call(ExtensionOperations.install, {
        requestKey: crypto.randomUUID(),
        namespace: "orphan_ext",
        version: "1.0.0",
        coreApiVersion: 1,
        dependencies: ["nonexistent"],
      }),
    );
    const ghKey = crypto.randomUUID();
    const ghArgs = {
      requestKey: ghKey,
      namespace: "github_app",
      version: "1.0.0",
      coreApiVersion: 1,
      provider: ExtensionProvider.github,
      capabilities: ["repo:read", "issue:comment"],
      operations: ["github.sync"],
    };
    const ghReply = await fixture.client.callTool({
      name: "extensions_install",
      arguments: ghArgs,
    });
    const gh = ExtensionResultSchema.parse(ghReply.structuredContent).result;
    const ghReplay = (await fixture.sdk.call(ExtensionOperations.install, ghArgs)).result;
    const collisionNs = await codeOf(
      fixture.sdk.call(ExtensionOperations.install, {
        ...ghArgs,
        requestKey: crypto.randomUUID(),
      }),
    );
    const collisionOp = await codeOf(
      fixture.sdk.call(ExtensionOperations.install, {
        requestKey: crypto.randomUUID(),
        namespace: "gitlab_app",
        version: "1.0.0",
        coreApiVersion: 1,
        provider: ExtensionProvider.gitlab,
        operations: ["github.sync"],
      }),
    );
    const depExt = (
      await fixture.sdk.call(ExtensionOperations.install, {
        requestKey: crypto.randomUUID(),
        namespace: "slack_bridge",
        version: "1.0.0",
        coreApiVersion: 1,
        provider: ExtensionProvider.slack,
        dependencies: ["github_app"],
        operations: ["slack.reply"],
      })
    ).result;
    const unapprovedPriv = await codeOf(
      fixture.sdk.call(ExtensionOperations.update, {
        id: gh.id,
        expectedRevision: gh.revision,
        requestKey: crypto.randomUUID(),
        version: "1.1.0",
        coreApiVersion: 1,
        capabilities: ["repo:read", "issue:comment", "pr:merge"],
        operations: ["github.sync"],
        privilegesApproved: false,
      }),
    );
    const updKey = crypto.randomUUID();
    const updArgs = {
      id: gh.id,
      expectedRevision: gh.revision,
      requestKey: updKey,
      version: "1.1.0",
      coreApiVersion: 1,
      capabilities: ["repo:read", "issue:comment", "pr:merge"],
      operations: ["github.sync", "github.write_back"],
      privilegesApproved: true,
    };
    const updated = (await fixture.sdk.call(ExtensionOperations.update, updArgs)).result;
    const updReplay = (await fixture.sdk.call(ExtensionOperations.update, updArgs)).result;
    const staleUpdate = await codeOf(
      fixture.sdk.call(ExtensionOperations.update, {
        ...updArgs,
        requestKey: crypto.randomUUID(),
        expectedRevision: 1,
      }),
    );
    const staleRemove = await codeOf(
      fixture.sdk.call(ExtensionOperations.remove, {
        id: gh.id,
        expectedRevision: 1,
        requestKey: crypto.randomUUID(),
      }),
    );
    const forgedCallback = await codeOf(
      fixture.sdk.call(ExtensionOperations.ingress, {
        extensionId: gh.id,
        deliveryId: "del-bad-sig",
        action: "issue.opened",
        payload: "{}",
        signature: "bad",
        expectedSignature: "good",
        mappedActorId: fixture.identity.identityId,
      }),
    );
    const unmappedUser = await codeOf(
      fixture.sdk.call(ExtensionOperations.ingress, {
        extensionId: gh.id,
        deliveryId: "del-no-actor",
        action: "issue.opened",
        payload: "{}",
        signature: "good",
        expectedSignature: "good",
        mappedActorId: null,
      }),
    );
    const loopEvent = await codeOf(
      fixture.sdk.call(ExtensionOperations.ingress, {
        extensionId: gh.id,
        deliveryId: "del-loop",
        action: "issue.opened",
        payload: "{}",
        signature: "good",
        expectedSignature: "good",
        mappedActorId: fixture.identity.identityId,
        originIsTitan: true,
      }),
    );
    const ingressArgs = {
      extensionId: gh.id,
      deliveryId: "del-ok-1",
      action: "issue.opened",
      payload: '{"issue":42}',
      signature: "sig-ok",
      expectedSignature: "sig-ok",
      mappedActorId: fixture.identity.identityId,
      writeBackUncertain: true,
    };
    const receipt = (await fixture.sdk.call(ExtensionOperations.ingress, ingressArgs)).result;
    const receiptReplay = (await fixture.sdk.call(ExtensionOperations.ingress, ingressArgs)).result;
    const changedDelivery = await codeOf(
      fixture.sdk.call(ExtensionOperations.ingress, { ...ingressArgs, payload: '{"issue":99}' }),
    );
    const removeDependedOn = await codeOf(
      fixture.sdk.call(ExtensionOperations.remove, {
        id: gh.id,
        expectedRevision: updated.revision,
        requestKey: crypto.randomUUID(),
      }),
    );
    const remDepKey = crypto.randomUUID();
    const removedDep = (
      await fixture.sdk.call(ExtensionOperations.remove, {
        id: depExt.id,
        expectedRevision: depExt.revision,
        requestKey: remDepKey,
      })
    ).result;
    const remDepReplay = (
      await fixture.sdk.call(ExtensionOperations.remove, {
        id: depExt.id,
        expectedRevision: depExt.revision,
        requestKey: remDepKey,
      })
    ).result;
    const currentGh = (await fixture.sdk.call(ExtensionOperations.read, { id: gh.id })).result;
    const removedGh =
      currentGh.state === "removed"
        ? currentGh
        : (
            await fixture.sdk.call(ExtensionOperations.remove, {
              id: gh.id,
              expectedRevision: currentGh.revision,
              requestKey: crypto.randomUUID(),
            })
          ).result;
    const ingressRemoved = await codeOf(
      fixture.sdk.call(ExtensionOperations.ingress, { ...ingressArgs, deliveryId: "del-after-rm" }),
    );
    const readBack = (await fixture.sdk.call(ExtensionOperations.read, { id: gh.id })).result;
    const listed = (await fixture.sdk.call(ExtensionOperations.list, {})).result;
    const missingRead = await codeOf(
      fixture.sdk.call(ExtensionOperations.read, { id: crypto.randomUUID() }),
    );
    const digestConflict = await codeOf(
      fixture.sdk.call(ExtensionOperations.install, { ...ghArgs, version: "2.0.0" }),
    );
    return {
      incompatibleApi,
      forbiddenCap,
      missingDep,
      ghReplaySame: ghReplay.id === gh.id,
      collisionNs,
      collisionOp,
      removeDependedOn,
      unapprovedPriv,
      updatedVersion: updated.activeVersion,
      updReplaySame: updReplay.revision === updated.revision,
      staleUpdate,
      staleRemove,
      forgedCallback,
      unmappedUser,
      loopEvent,
      receiptAdmitted: receipt.admitted && receipt.writeBackUncertain,
      receiptReplaySame: receiptReplay.deliveryId === receipt.deliveryId,
      changedDelivery,
      removedDepState: removedDep.state,
      remDepReplaySame: remDepReplay.revision === removedDep.revision,
      removedGhState: removedGh.state,
      ingressRemoved,
      readMatches: readBack.revision === removedGh.revision,
      listedCount: listed.length,
      missingRead,
      digestConflict,
    };
  });
}

export async function federationLifecycleJourney() {
  return usingDelivery(async (fixture) => {
    const badProto = await codeOf(
      fixture.sdk.call(FederationOperations.join, {
        requestKey: crypto.randomUUID(),
        orgId: "acme",
        name: "old-node",
        mode: FederationMode.hosted,
        protocolVersion: 99,
      }),
    );
    const rootKey = crypto.randomUUID();
    const rootArgs = {
      requestKey: rootKey,
      orgId: "acme",
      name: "hosted-root",
      mode: FederationMode.hosted,
      isCoordinator: true,
    };
    const rootReply = await fixture.client.callTool({
      name: "federation_join",
      arguments: rootArgs,
    });
    const root = FederationNodeResultSchema.parse(rootReply.structuredContent).result;
    const rootReplay = (await fixture.sdk.call(FederationOperations.join, rootArgs)).result;
    const wrongOrgParent = await codeOf(
      fixture.sdk.call(FederationOperations.join, {
        requestKey: crypto.randomUUID(),
        orgId: "other-org",
        name: "bad-child",
        mode: FederationMode.local,
        parentNodeId: root.id,
      }),
    );
    const localChild = (
      await fixture.sdk.call(FederationOperations.join, {
        requestKey: crypto.randomUUID(),
        orgId: "acme",
        name: "local-dev",
        mode: FederationMode.local,
        parentNodeId: root.id,
        activeWorkCount: 2,
      })
    ).result;
    const succeedKey = crypto.randomUUID();
    const succeedArgs = {
      requestKey: succeedKey,
      nodeId: root.id,
      expectedRevision: root.revision,
      newTerm: 2,
    };
    const succeeded = (await fixture.sdk.call(FederationOperations.succeed, succeedArgs)).result;
    const succeedReplay = (await fixture.sdk.call(FederationOperations.succeed, succeedArgs))
      .result;
    const staleTermSucceed = await codeOf(
      fixture.sdk.call(FederationOperations.succeed, {
        requestKey: crypto.randomUUID(),
        nodeId: root.id,
        expectedRevision: succeeded.revision,
        newTerm: 2,
      }),
    );
    const partitionedWrite = await codeOf(
      fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: root.id,
        title: "Stale leader write",
        visibility: GraphVisibility.shared,
        coordinatorTerm: 1,
      }),
    );
    const parentPrivateDenied = await codeOf(
      fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: localChild.id,
        title: "Private local note",
        visibility: GraphVisibility.private,
        coordinatorTerm: 1,
        requestedByParent: true,
      }),
    );
    const privateDepDenied = await codeOf(
      fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: root.id,
        title: "Shared with private dep",
        visibility: GraphVisibility.shared,
        coordinatorTerm: 2,
        privateDependencies: [crypto.randomUUID()],
      }),
    );
    const noQuorumDenied = await codeOf(
      fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: root.id,
        title: "Shared without quorum",
        visibility: GraphVisibility.shared,
        coordinatorTerm: 2,
        quorumAvailable: false,
      }),
    );
    const localPrivateOffline = (
      await fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: localChild.id,
        title: "Offline local private work",
        visibility: GraphVisibility.private,
        coordinatorTerm: 1,
        quorumAvailable: false,
      })
    ).result;
    const syncKey = crypto.randomUUID();
    const syncArgs = {
      requestKey: syncKey,
      nodeId: root.id,
      title: "Shared architecture claim",
      visibility: GraphVisibility.shared,
      coordinatorTerm: 2,
      cursor: 10,
    };
    const shared = (await fixture.sdk.call(FederationOperations.sync, syncArgs)).result;
    const syncReplay = (await fixture.sdk.call(FederationOperations.sync, syncArgs)).result;
    const resumed = (
      await fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: root.id,
        graphId: shared.id,
        expectedRevision: shared.revision,
        title: "Shared architecture claim v2",
        visibility: GraphVisibility.shared,
        coordinatorTerm: 2,
        cursor: 20,
      })
    ).result;
    const staleTermGraphUpdate = await codeOf(
      fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: localChild.id,
        graphId: shared.id,
        expectedRevision: resumed.revision,
        title: "Stale term graph update",
        visibility: GraphVisibility.shared,
        coordinatorTerm: 1,
        cursor: 21,
      }),
    );
    const retractStaleTerm = await codeOf(
      fixture.sdk.call(FederationOperations.retract, {
        requestKey: crypto.randomUUID(),
        graphId: shared.id,
        expectedRevision: resumed.revision,
        coordinatorTerm: 1,
      }),
    );
    const retKey = crypto.randomUUID();
    const retArgs = {
      requestKey: retKey,
      graphId: shared.id,
      expectedRevision: resumed.revision,
      coordinatorTerm: 2,
    };
    const retracted = (await fixture.sdk.call(FederationOperations.retract, retArgs)).result;
    const retReplay = (await fixture.sdk.call(FederationOperations.retract, retArgs)).result;
    const updateAfterRetract = await codeOf(
      fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: root.id,
        graphId: shared.id,
        expectedRevision: retracted.revision,
        title: "Revoked copy returns",
        visibility: GraphVisibility.shared,
        coordinatorTerm: 2,
        cursor: 25,
      }),
    );
    const leaveBlocked = await codeOf(
      fixture.sdk.call(FederationOperations.linkState, {
        requestKey: crypto.randomUUID(),
        nodeId: localChild.id,
        expectedRevision: localChild.revision,
        linkState: FederationLinkState.departed,
      }),
    );
    const revokeKey = crypto.randomUUID();
    const revokeArgs = {
      requestKey: revokeKey,
      nodeId: localChild.id,
      expectedRevision: localChild.revision,
      linkState: FederationLinkState.revoked,
    };
    const revoked = (await fixture.sdk.call(FederationOperations.linkState, revokeArgs)).result;
    const revokeReplay = (await fixture.sdk.call(FederationOperations.linkState, revokeArgs))
      .result;
    const revokedSync = await codeOf(
      fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: localChild.id,
        title: "Revoked node sync",
        visibility: GraphVisibility.shared,
        coordinatorTerm: 2,
      }),
    );
    const revokedSucceed = await codeOf(
      fixture.sdk.call(FederationOperations.succeed, {
        requestKey: crypto.randomUUID(),
        nodeId: localChild.id,
        expectedRevision: revoked.revision,
        newTerm: 3,
      }),
    );
    const listed = (await fixture.sdk.call(FederationOperations.list, {})).result;
    const missingNode = await codeOf(
      fixture.sdk.call(FederationOperations.succeed, {
        requestKey: crypto.randomUUID(),
        nodeId: crypto.randomUUID(),
        expectedRevision: 1,
        newTerm: 2,
      }),
    );
    const missingGraph = await codeOf(
      fixture.sdk.call(FederationOperations.retract, {
        requestKey: crypto.randomUUID(),
        graphId: crypto.randomUUID(),
        expectedRevision: 1,
        coordinatorTerm: 2,
      }),
    );
    const digestConflict = await codeOf(
      fixture.sdk.call(FederationOperations.join, { ...rootArgs, name: "changed" }),
    );
    return {
      badProto,
      rootReplaySame: rootReplay.id === root.id,
      wrongOrgParent,
      succeededTerm: succeeded.coordinatorTerm,
      succeedReplaySame: succeedReplay.revision === succeeded.revision,
      staleTermSucceed,
      partitionedWrite,
      parentPrivateDenied,
      privateDepDenied,
      noQuorumDenied,
      localPrivateOfflineOk: localPrivateOffline.originNodeId === localChild.id,
      syncReplaySame: syncReplay.id === shared.id,
      resumedCursor: resumed.cursor,
      staleTermGraphUpdate,
      retractStaleTerm,
      retractedFlag: retracted.retracted,
      retReplaySame: retReplay.revision === retracted.revision,
      updateAfterRetract,
      leaveBlocked,
      revokedState: revoked.linkState,
      revokeReplaySame: revokeReplay.revision === revoked.revision,
      revokedSync,
      revokedSucceed,
      listedNodes: listed.nodes.length,
      listedGraph: listed.graph.length,
      missingNode,
      missingGraph,
      digestConflict,
    };
  });
}
