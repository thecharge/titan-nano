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
  type JiraIssuePayload,
  JiraIssuePayloadSchema,
} from "@titan/types";

export class JiraAdapter {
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
        provider: AdapterProvider.jira,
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

  async ingestIssueEvent(
    connectionId: string,
    requestKey: string,
    payload: unknown,
    signatureHex: string,
  ): Promise<AdapterEventRecord> {
    const parsed = JiraIssuePayloadSchema.safeParse(payload);
    if (!parsed.success) throw new Error(AdapterKitMessages.contractDrift);
    const data: JiraIssuePayload = parsed.data;
    return (
      await this.client.call(AdapterOperations.webhookIngest, {
        requestKey,
        connectionId,
        deliveryId: data.deliveryId,
        instanceUrl: this.#config.instanceUrl,
        rawPayload: JSON.stringify(data),
        signatureHex,
        externalActor: data.externalActor,
        threadKey: AdapterKitSettings.jiraThreadPrefix + data.issueKey,
        requireMappedActor: false,
      })
    ).result;
  }

  async transitionIssue(
    connectionId: string,
    requestKey: string,
    issueKey: string,
    transition: string,
    comment: string,
    nowMs?: number,
  ): Promise<AdapterDispatchOutcome> {
    return (
      await this.client.call(AdapterOperations.dispatch, {
        requestKey,
        connectionId,
        action: AdapterKitSettings.jiraTransitionAction,
        requiredScope: AdapterKitSettings.jiraWriteScope,
        targetKey: AdapterKitSettings.jiraThreadPrefix + issueKey,
        body: JSON.stringify({ issueKey, transition, comment }),
        nowMs,
      })
    ).result;
  }

  async renewOAuthToken(
    connectionId: string,
    expectedRevision: number,
    requestKey: string,
    accessToken: string,
    tokenExpiresAt: number,
    revoked = false,
  ): Promise<AdapterPublicConnection> {
    return (
      await this.client.call(AdapterOperations.rotateToken, {
        requestKey,
        connectionId,
        expectedRevision,
        accessToken,
        tokenExpiresAt,
        revoked,
      })
    ).result;
  }

  signWebhook(payload: JiraIssuePayload): string {
    return signAdapterPayload(this.#config.webhookSecret, JSON.stringify(payload));
  }
}
