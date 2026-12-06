import {
  ApiContract,
  type ContractField,
  ErrorCode,
  SdkSettings,
  ServerSettings,
  Text,
} from "@titan/constants";
import { z } from "zod";
import type { OperationSchemas } from "./operations.ts";

export const SdkConfigurationSchema = z.strictObject({
  origin: z.url().refine((value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    const protocol =
      url.protocol === SdkSettings.secureProtocol ||
      (url.protocol === SdkSettings.localProtocol && ServerSettings.localHosts.has(url.hostname));
    return (
      protocol &&
      url.username === Text.empty &&
      url.password === Text.empty &&
      url.pathname === SdkSettings.rootPath &&
      url.search === Text.empty &&
      url.hash === Text.empty
    );
  }),
  apiVersion: z.literal(ApiContract.version).default(ApiContract.version),
  maxAttempts: z.int().min(1).max(SdkSettings.maximumAttempts).default(SdkSettings.attempts),
  retryDelayMs: z
    .int()
    .min(1)
    .max(SdkSettings.maximumRetryDelayMs)
    .default(SdkSettings.retryDelayMs),
  token: z.string().min(1).max(8192).regex(SdkSettings.tokenPattern).optional(),
  contextId: z.uuid().default(() => crypto.randomUUID()),
  timeoutMs: z.int().positive().max(SdkSettings.maximumTimeoutMs).default(SdkSettings.timeoutMs),
});
export const ApiErrorSchema = z.strictObject({ error: z.enum(ErrorCode) });
export type SdkConfigurationInput = z.input<typeof SdkConfigurationSchema>;
export type SdkConfiguration = z.output<typeof SdkConfigurationSchema>;
export type ApiErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
export type OperationKey = keyof typeof OperationSchemas;
export type OperationInput<K extends OperationKey> = z.input<
  (typeof OperationSchemas)[K][ContractField.Input]
>;
export type OperationOutput<K extends OperationKey> = z.output<
  (typeof OperationSchemas)[K][ContractField.Output]
>;
