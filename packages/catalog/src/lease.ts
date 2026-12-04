import type { LeaseCheck } from "@titan/types";

export function acceptLease(input: LeaseCheck): boolean {
  return (
    input.running &&
    input.actor === input.caller &&
    input.session === input.expectedSession &&
    input.token === input.expectedToken &&
    input.now >= 0n &&
    input.startedAt >= 0n &&
    input.startedAt <= input.now &&
    input.maximumRuntime > 0n &&
    input.expiresAt > input.now &&
    input.now - input.startedAt < input.maximumRuntime
  );
}
