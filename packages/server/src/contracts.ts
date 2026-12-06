import type { OperationDefinition } from "@titan/types";
import { openapi } from "./registry.ts";

export class ServerContracts {
  private specification: string | undefined;

  constructor(readonly registry: readonly OperationDefinition[]) {}

  openapi(): string {
    this.specification ??= JSON.stringify(openapi(this.registry));
    return this.specification;
  }
}
