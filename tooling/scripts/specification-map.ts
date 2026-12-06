import { DocumentCheck, SpecificationCheck } from "@titan/constants";
import { SpecificationMessage, SpecificationReason, specificationFinding } from "@titan/messages";
import type { SpecificationFacts } from "@titan/types";
import { specificationKey } from "./specification-text.ts";

export function inspectAcceptanceMap(
  text: string,
  tasks: ReadonlyMap<string, boolean>,
  facts: SpecificationFacts,
): string[] {
  if (!text.length) return [SpecificationMessage.MissingMap];
  const errors: string[] = [];
  const lines = text.trimEnd().split(DocumentCheck.Line);
  const header = lines.shift()?.split(SpecificationCheck.FieldSeparator);
  if (JSON.stringify(header) !== JSON.stringify(SpecificationCheck.RowFields))
    return [SpecificationMessage.AcceptanceHeader];
  const mapped = new Set<string>();
  const finding = (reason: string, key: string) =>
    errors.push(specificationFinding(DocumentCheck.Tasks, reason, key));
  for (const line of lines) {
    const [capability, requirement, scenario, task, stage, level, status, ...extra] = line.split(
      SpecificationCheck.FieldSeparator,
    );
    if (
      [capability, requirement, scenario, task, stage, level, status].some((value) => !value) ||
      extra.length
    ) {
      errors.push(SpecificationMessage.AcceptanceRow);
      continue;
    }
    const key = specificationKey(
      capability ?? DocumentCheck.Empty,
      scenario ?? DocumentCheck.Empty,
    );
    if (mapped.has(key)) finding(SpecificationReason.DuplicateMapping, key);
    mapped.add(key);
    if (!facts.scenarios.has(key)) finding(SpecificationReason.UnknownScenario, key);
    else if (facts.scenarios.get(key) !== requirement)
      finding(SpecificationReason.RequirementMismatch, key);
    inspectMappingPolicy(
      task ?? DocumentCheck.Empty,
      stage ?? DocumentCheck.Empty,
      level ?? DocumentCheck.Empty,
      status ?? DocumentCheck.Empty,
      key,
      tasks,
      finding,
    );
  }
  for (const key of facts.scenarios.keys()) {
    if (!mapped.has(key)) finding(SpecificationReason.MissingMapping, key);
  }
  return errors;
}

function inspectMappingPolicy(
  task: string,
  stage: string,
  level: string,
  status: string,
  key: string,
  tasks: ReadonlyMap<string, boolean>,
  finding: (reason: string, key: string) => void,
): void {
  if (!tasks.has(task ?? DocumentCheck.Empty))
    finding(SpecificationReason.AbsentTask, task ?? DocumentCheck.Empty);
  if (!SpecificationCheck.Stage.some((value) => value === stage))
    finding(SpecificationReason.Stage, key);
  if (!SpecificationCheck.Level.some((value) => value === level))
    finding(SpecificationReason.Level, key);
  if (!SpecificationCheck.Status.some((value) => value === status))
    finding(SpecificationReason.Status, key);
  if (tasks.get(task ?? DocumentCheck.Empty) && status === SpecificationCheck.Pending)
    finding(SpecificationReason.CompletedPending, key);
}
