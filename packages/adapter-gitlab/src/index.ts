import { AdapterKitSettings, AdapterOperations, AdapterProvider } from "@titan/constants";
import { assertIsolatedLocalEndpoint, signAdapterPayload } from "@titan/extension-kit";
import { AdapterKitMessages } from "@titan/messages";
import type { TitanClient } from "@titan/sdk";
import {
  type AdapterDispatchOutcome,
  type AdapterEventRecord,
  type AdapterKitConfig,
  AdapterKitConfigSchema,
  type AdapterPublicConnection,
  type GitLabMrPayload,
  GitLabMrPayloadSchema,
} from "@titan/types";

export class GitLabAdapter {
  readonly #config: AdapterKitConfig;

  constructor(
    private readonly client: TitanClient,
    config: AdapterKitConfig,
  ) {
    this.#config = AdapterKitConfigSchema.parse(config);
    assertIsolatedLocalEndpoint(this.#config.instanceUrl, this.#config.allowExternalHost);
  }

  async register(requestKey: string): Promise<AdapterPublicConnection> {
    return (
      await this.client.call(AdapterOperations.register, {
        requestKey,
        provider: AdapterProvider.gitlab,
        name: this.#config.name,
        instanceUrl: this.#config.instanceUrl,
        declaredVersion: this.#config.declaredVersion,
        deliveryMode: this.#config.deliveryMode,
        webhookSecret: this.#config.webhookSecret,
        accessToken: this.#config.accessToken,
        tokenExpiresAt: this.#config.tokenExpiresAt,
        scopes: this.#config.scopes,
        actorMap: this.#config.actorMap,
      })
    ).result;
  }

  async ingestMergeRequestWebhook(
    connectionId: string,
    requestKey: string,
    payload: unknown,
    signatureHex: string,
  ): Promise<AdapterEventRecord> {
    const parsed = GitLabMrPayloadSchema.safeParse(payload);
    if (!parsed.success) throw new Error(AdapterKitMessages.contractDrift);
    const data: GitLabMrPayload = parsed.data;
    return (
      await this.client.call(AdapterOperations.webhookIngest, {
        requestKey,
        connectionId,
        deliveryId: data.deliveryId,
        instanceUrl: data.instanceUrl,
        rawPayload: JSON.stringify(data),
        signatureHex,
        externalActor: data.externalActor,
        threadKey:
          AdapterKitSettings.gitlabThreadPrefix +
          data.projectPath +
          AdapterKitSettings.slash +
          String(data.mergeRequestIid),
        requireMappedActor: false,
      })
    ).result;
  }

  async postMergeRequestNote(
    connectionId: string,
    requestKey: string,
    mergeRequestIid: number,
    note: string,
  ): Promise<AdapterDispatchOutcome> {
    return (
      await this.client.call(AdapterOperations.dispatch, {
        requestKey,
        connectionId,
        action: AdapterKitSettings.gitlabMrAction,
        requiredScope: AdapterKitSettings.gitlabWriteScope,
        targetKey: AdapterKitSettings.gitlabThreadPrefix + String(mergeRequestIid),
        body: JSON.stringify({ mergeRequestIid, note }),
      })
    ).result;
  }

  async rotateToken(
    connectionId: string,
    expectedRevision: number,
    requestKey: string,
    accessToken: string,
    tokenExpiresAt: number,
  ): Promise<AdapterPublicConnection> {
    return (
      await this.client.call(AdapterOperations.rotateToken, {
        requestKey,
        connectionId,
        expectedRevision,
        accessToken,
        tokenExpiresAt,
      })
    ).result;
  }

  signWebhook(payload: GitLabMrPayload): string {
    return signAdapterPayload(this.#config.webhookSecret, JSON.stringify(payload));
  }
}
