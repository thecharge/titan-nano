import { expect, test } from "bun:test";
import { ContainerActionSchema, ContainerEngineSchema } from "@titan/types";
import { containerPlan } from "../../../tooling/scripts/container-plan.ts";
import {
  containerActionCases,
  containerEngineCases,
  containerPlanCases,
} from "../../factories/containers.ts";

test.each(containerPlanCases)(
  "uses the same bounded container plan: $engine $action",
  ({ engine, action, verb }) => {
    const command = containerPlan(
      ContainerEngineSchema.parse(engine),
      ContainerActionSchema.parse(action),
    );
    expect(command[0]).toBe(engine);
    expect(command[1]).toBe(verb);
    expect(command).not.toContain("--privileged");
    expect(command).not.toContain("/var/run/docker.sock");
  },
);

test.each(containerEngineCases)(
  "rejects unchecked engine commands: $engine",
  ({ engine, allowed }) => {
    expect(ContainerEngineSchema.safeParse(engine).success).toBe(allowed);
  },
);

test.each(containerActionCases)(
  "rejects unscoped cleanup actions: $action",
  ({ action, allowed }) => {
    expect(ContainerActionSchema.safeParse(action).success).toBe(allowed);
  },
);
