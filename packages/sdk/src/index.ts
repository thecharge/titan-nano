import {
  ApiContract,
  ErrorCode,
  EventSettings,
  McpReadOnlyOperations,
  OperationName,
  PeopleOperations,
  PeopleSettings,
  ProjectOperations,
  ProjectSettings,
  RunField,
  RunOperations,
  SdkSettings,
  ServerSettings,
} from "@titan/constants";
import { readResponseBytes } from "@titan/streams";
import {
  ApiErrorSchema,
  type CatalogEvent,
  type EventStreamInput,
  type OperationInput,
  type OperationKey,
  type OperationOutput,
  OperationSchemas,
  type SdkConfiguration,
  type SdkConfigurationInput,
  SdkConfigurationSchema,
} from "@titan/types/client";
import { TitanClientError } from "./error.ts";
import { readEventStream } from "./events.ts";
import { sdkRequest } from "./request.ts";
import { watchEvents } from "./watch.ts";

export type {
  ApiErrorCode,
  CatalogEvent,
  OperationInput,
  OperationKey,
  OperationOutput,
  ReadEventsInput,
  SdkConfigurationInput,
} from "@titan/types/client";
export { TitanClientError } from "./error.ts";

export class TitanClient {
  readonly #configuration: SdkConfiguration;

  constructor(configuration: SdkConfigurationInput) {
    this.#configuration = SdkConfigurationSchema.parse(configuration);
  }

  get contextId(): string {
    return this.#configuration.contextId;
  }

  watchEvents(
    input: EventStreamInput = {},
    signal?: AbortSignal,
  ): AsyncGenerator<CatalogEvent, void> {
    return watchEvents(this.events.bind(this), this.#configuration, input, signal);
  }

  async *events(
    input: EventStreamInput = {},
    signal?: AbortSignal,
  ): AsyncGenerator<CatalogEvent, void> {
    const operation = eventOperation(input);
    const parameters = OperationSchemas[operation].input.parse(input);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.#configuration.timeoutMs);
    try {
      const headers = this.#headers();
      headers.set(EventSettings.accept, EventSettings.media);
      headers.set(EventSettings.lastEventId, parameters.after);
      const response = await fetch(
        new URL(ApiContract.prefix + operation, this.#configuration.origin),
        {
          method: ServerSettings.post,
          headers,
          body: JSON.stringify(parameters),
          redirect: SdkSettings.redirect,
          signal:
            signal === undefined ? controller.signal : AbortSignal.any([signal, controller.signal]),
        },
      );
      await this.#checkVersion(response);
      if (!response.ok) await this.#decode(operation, response);
      if (response.headers.get(EventSettings.contentType) !== EventSettings.media)
        throw new TitanClientError(ErrorCode.invalidResponse, response.status);
      yield* readEventStream(response, controller);
    } finally {
      clearTimeout(timeout);
      controller.abort();
    }
  }

  async call<K extends OperationKey>(
    operation: K,
    input: OperationInput<K>,
    signal?: AbortSignal,
  ): Promise<OperationOutput<K>> {
    const schema = OperationSchemas[operation];
    if (!schema) throw new TitanClientError(ErrorCode.invalid, 0);
    const parsed = schema.input.parse(input);
    const body = JSON.stringify(parsed);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.#configuration.timeoutMs);
    try {
      const response = await sdkRequest(
        new URL(ApiContract.prefix + operation, this.#configuration.origin),
        {
          method: ServerSettings.post,
          headers: this.#headers(),
          body,
          redirect: SdkSettings.redirect,
        },
        this.#configuration,
        signal === undefined ? controller.signal : AbortSignal.any([signal, controller.signal]),
        McpReadOnlyOperations.has(operation) || Object.hasOwn(parsed, SdkSettings.requestKey),
      );
      return await this.#decode(operation, response);
    } finally {
      clearTimeout(timeout);
      controller.abort();
    }
  }

  #headers(): Headers {
    const headers = new Headers({
      [ServerSettings.origin]: new URL(this.#configuration.origin).origin,
    });
    headers.set(EventSettings.contentType, ServerSettings.json);
    headers.set(ApiContract.header, this.#configuration.apiVersion);
    headers.set(ProjectSettings.contextHeader, this.#configuration.contextId);
    if (this.#configuration.token !== undefined)
      headers.set(SdkSettings.authorization, SdkSettings.bearer + this.#configuration.token);
    return headers;
  }

  async #decode<K extends OperationKey>(
    operation: K,
    response: Response,
  ): Promise<OperationOutput<K>> {
    await this.#checkVersion(response);
    const bytes = await readResponseBytes(response, SdkSettings.maximumResponseBytes);
    let value: unknown;
    try {
      value = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      throw new TitanClientError(ErrorCode.invalidResponse, response.status);
    }
    if (!response.ok) {
      const error = ApiErrorSchema.safeParse(value);
      throw new TitanClientError(
        error.success ? error.data.error : ErrorCode.invalidResponse,
        response.status,
      );
    }
    const result = OperationSchemas[operation].output.safeParse(value);
    if (!result.success) throw new TitanClientError(ErrorCode.invalidResponse, response.status);
    return result.data as OperationOutput<K>;
  }

  async #checkVersion(response: Response): Promise<void> {
    const version = response.headers.get(ApiContract.header);
    if (version !== null && version !== this.#configuration.apiVersion) {
      await response.body?.cancel();
      throw new TitanClientError(ErrorCode.apiVersion, response.status);
    }
  }
}

function eventOperation(input: EventStreamInput) {
  if (PeopleSettings.topicField in input)
    return input.topic === ProjectSettings.topic
      ? ProjectOperations.events
      : PeopleOperations.events;
  return RunField.id in input ? RunOperations.events : OperationName.eventsRead;
}
