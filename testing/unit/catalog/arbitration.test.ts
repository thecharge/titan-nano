import { expect, test } from "bun:test";
import {
  challengerAdmissionCases,
  checkWorkflowChallengers,
  runChallengerAdmission,
  runStepAcceptance,
  stepAcceptanceCases,
  workflowChallengerCases,
} from "../../factories/arbitration-unit.ts";

test.each(challengerAdmissionCases)(
  "enforces independent challenger admission: $name",
  ({ input, expected }) => {
    expect(runChallengerAdmission(input)).toBe(expected);
  },
);

test.each(stepAcceptanceCases)(
  "enforces evidence-bound step acceptance: $name",
  ({ input, expected }) => {
    expect(runStepAcceptance(input)).toBe(expected);
  },
);

test.each(workflowChallengerCases)(
  "checks workflow step challengers: $name",
  ({ challengers, valid }) => {
    expect(checkWorkflowChallengers(challengers)).toBe(valid);
  },
);
