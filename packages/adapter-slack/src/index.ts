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
  type SlackThreadPayload,
  SlackThreadPayloadSchema,
} from "@titan/types";

export class SlackAdapter {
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
        provider: AdapterProvider.slack,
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

  async ingestThreadCallback(
    connectionId: string,
    requestKey: string,
    payload: unknown,
    signatureHex: string,
    requireMappedActor = true,
  ): Promise<AdapterEventRecord> {
    const parsed = SlackThreadPayloadSchema.safeParse(payload);
    if (!parsed.success) throw new Error(AdapterKitMessages.contractDrift);
    const data: SlackThreadPayload = parsed.data;
    return (
      await this.client.call(AdapterOperations.webhookIngest, {
        requestKey,
        connectionId,
        deliveryId: data.deliveryId,
        instanceUrl: this.#config.instanceUrl,
        rawPayload: JSON.stringify(data),
        signatureHex,
        externalActor: data.externalActor,
        threadKey:
          AdapterKitSettings.slackThreadPrefix +
          data.channel +
          AdapterKitSettings.colon +
          data.threadTs,
        requireMappedActor,
      })
    ).result;
  }

  async replyToThread(
    connectionId: string,
    requestKey: string,
    channel: string,
    threadTs: string,
    text: string,
  ): Promise<AdapterDispatchOutcome> {
    return (
      await this.client.call(AdapterOperations.dispatch, {
        requestKey,
        connectionId,
        action: AdapterKitSettings.slackReplyAction,
        requiredScope: AdapterKitSettings.slackWriteScope,
        targetKey:
          AdapterKitSettings.slackThreadPrefix + channel + AdapterKitSettings.colon + threadTs,
        body: JSON.stringify({ channel, threadTs, text }),
      })
    ).result;
  }

  signCallback(payload: SlackThreadPayload): string {
    return signAdapterPayload(this.#config.webhookSecret, JSON.stringify(payload));
  }
}
