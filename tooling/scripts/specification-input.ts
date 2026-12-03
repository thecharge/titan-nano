import { DocumentCheck, SpecificationCheck } from "@titan/constants";
import { SpecificationMessage, SpecificationReason, specificationFinding } from "@titan/messages";
import { type SpecificationInput, SpecificationInputSchema } from "@titan/types";
import { inspectAcceptanceMap } from "./specification-map.ts";
import { inspectSpecifications } from "./specification-text.ts";

function inspectCommandInventory(input: SpecificationInput): string[] {
  if (input.name !== SpecificationCheck.Legacy) return [];
  const block = input.tasks.match(SpecificationCheck.CommandBlock)?.[0];
  if (!block) return [SpecificationMessage.MissingCommand];
  const errors: string[] = [];
  const commands = new Set(
    [...block.matchAll(SpecificationCheck.Command)].map((match) => match[1]),
  );
  const used = Object.values(input.specs).flatMap((text) =>
    [...text.matchAll(SpecificationCheck.CommandUse)].map((match) => match[1]),
  );
  for (const command of used) {
    if (command && !commands.has(command))
      errors.push(specificationFinding(input.name, SpecificationReason.AbsentCommand, command));
  }
  if (Number(block.match(SpecificationCheck.CommandCount)?.[1]) !== commands.size)
    errors.push(SpecificationMessage.CommandCount);
  return errors;
}

export function inspectSpecificationInput(value: unknown): string[] {
  const input = SpecificationInputSchema.parse(value);
  const facts = inspectSpecifications(input.specs);
  const errors = [...facts.errors, ...inspectCommandInventory(input)];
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
    for (const match of line.matchAll(SpecificationCheck.Quoted)) {
      if (!labels.has(match[1]))
        errors.push(
          specificationFinding(
            input.name,
            SpecificationReason.NamedScenario,
            match[1] ?? DocumentCheck.Empty,
          ),
        );
    }
  }
  errors.push(...inspectAcceptanceMap(input.acceptance, tasks, facts));
  for (const text of [input.proposal, input.design, ...Object.values(input.specs)]) {
    for (const match of text.matchAll(SpecificationCheck.Reference)) {
      if (match[1] && !present.has(match[1]))
        errors.push(specificationFinding(input.name, SpecificationReason.AbsentSpec, match[1]));
    }
  }
  return errors;
}
