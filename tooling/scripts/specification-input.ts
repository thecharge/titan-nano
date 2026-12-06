import { DocumentCheck, SpecificationCheck } from "@titan/constants";
import { SpecificationMessage, SpecificationReason, specificationFinding } from "@titan/messages";
import { SpecificationInputSchema } from "@titan/types";
import { inspectAcceptanceMap } from "./specification-map.ts";
import { inspectSpecifications } from "./specification-text.ts";

export function inspectSpecificationInput(value: unknown): string[] {
  const input = SpecificationInputSchema.parse(value);
  const facts = inspectSpecifications(input.specs);
  const errors = [...facts.errors];
  const declared = new Set(
    [...input.proposal.matchAll(SpecificationCheck.Capability)].map((match) => match[1]),
  );
  const present = new Set(Object.keys(input.specs));
  const changed = [...declared.symmetricDifference(present)].join(DocumentCheck.Space);
  if (changed)
    errors.push(specificationFinding(input.name, SpecificationReason.Capabilities, changed));
  const taskMatches = [...input.tasks.matchAll(SpecificationCheck.Task)];
  const tasks = new Map(
    taskMatches.map((match) => [
      match[2] ?? DocumentCheck.Empty,
      match[1] === SpecificationCheck.Done,
    ]),
  );
  if (tasks.size !== taskMatches.length) errors.push(SpecificationMessage.DuplicateTask);
  const labels = new Set([...facts.scenarios.keys()].map((key) => JSON.parse(key)[1]));
  for (const line of input.tasks.split(DocumentCheck.Line)) {
    if (!line.includes(SpecificationCheck.ScenarioWord)) continue;
    inspectScenarioLabels(input.name, line, labels, errors);
  }
  errors.push(...inspectAcceptanceMap(input.acceptance, tasks, facts));
  for (const text of [input.proposal, input.design, ...Object.values(input.specs)]) {
    inspectReferences(input.name, text, present, errors);
  }
  return errors;
}

function inspectScenarioLabels(
  name: string,
  line: string,
  labels: Set<string>,
  errors: string[],
): void {
  for (const match of line.matchAll(SpecificationCheck.Quoted)) {
    if (!labels.has(match[1] ?? DocumentCheck.Empty))
      errors.push(
        specificationFinding(
          name,
          SpecificationReason.NamedScenario,
          match[1] ?? DocumentCheck.Empty,
        ),
      );
  }
}

function inspectReferences(
  name: string,
  text: string,
  present: Set<string>,
  errors: string[],
): void {
  for (const match of text.matchAll(SpecificationCheck.Reference)) {
    if (match[1] && !present.has(match[1]))
      errors.push(specificationFinding(name, SpecificationReason.AbsentSpec, match[1]));
  }
}
