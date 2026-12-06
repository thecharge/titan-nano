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
  type GitHubIssuePayload,
  GitHubIssuePayloadSchema,
} from "@titan/types";

export class GitHubAdapter {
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
        provider: AdapterProvider.github,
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

  async ingestIssueWebhook(
    connectionId: string,
    requestKey: string,
    payload: unknown,
    signatureHex: string,
    nowMs?: number,
  ): Promise<AdapterEventRecord> {
    const parsed = GitHubIssuePayloadSchema.safeParse(payload);
    if (!parsed.success) throw new Error(AdapterKitMessages.contractDrift);
    const data: GitHubIssuePayload = parsed.data;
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
          AdapterKitSettings.githubThreadPrefix +
          data.repository +
          AdapterKitSettings.slash +
          String(data.issueNumber),
        requireMappedActor: false,
        nowMs,
      })
    ).result;
  }

  async postReviewComment(
    connectionId: string,
    requestKey: string,
    issueNumber: number,
    body: string,
    nowMs?: number,
  ): Promise<AdapterDispatchOutcome> {
    return (
      await this.client.call(AdapterOperations.dispatch, {
        requestKey,
        connectionId,
        action: AdapterKitSettings.githubReviewAction,
        requiredScope: AdapterKitSettings.githubWriteScope,
        targetKey: AdapterKitSettings.githubThreadPrefix + String(issueNumber),
        body: JSON.stringify({ issueNumber, body }),
        nowMs,
      })
    ).result;
  }

  async rotateOrRevoke(
    connectionId: string,
    expectedRevision: number,
    requestKey: string,
    revoked: boolean,
    accessToken?: string,
    tokenExpiresAt?: number,
  ): Promise<AdapterPublicConnection> {
    return (
      await this.client.call(AdapterOperations.rotateToken, {
        requestKey,
        connectionId,
        expectedRevision,
        revoked,
        accessToken,
        tokenExpiresAt,
      })
    ).result;
  }

  signWebhook(payload: GitHubIssuePayload): string {
    return signAdapterPayload(this.#config.webhookSecret, JSON.stringify(payload));
  }
}
