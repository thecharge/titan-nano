import { DocumentCheck, SpecificationCheck } from "@titan/constants";
import { SpecificationReason, specificationFinding } from "@titan/messages";
import type { SpecificationFacts } from "@titan/types";

export function specificationKey(capability: string, scenario: string): string {
  return JSON.stringify([capability, scenario]);
}

function inspectScenarios(
  capability: string,
  title: string,
  block: string,
  facts: SpecificationFacts,
): void {
  const cases = block.split(SpecificationCheck.Scenario).slice(1);
  const finding = (reason: string, value: string) =>
    specificationFinding(capability, reason, value);
  if (!cases.length) facts.errors.push(finding(SpecificationReason.MissingScenario, title));
  for (const scenario of cases) {
    const label = scenario.split(DocumentCheck.Line)[0] ?? DocumentCheck.Empty;
    const key = specificationKey(capability, label);
    if (facts.scenarios.has(key))
      facts.errors.push(finding(SpecificationReason.DuplicateScenario, label));
    facts.scenarios.set(key, title);
    if (!scenario.includes(SpecificationCheck.When) || !scenario.includes(SpecificationCheck.Then))
      facts.errors.push(finding(SpecificationReason.MissingConditions, label));
  }
}

export function inspectSpecifications(specs: Readonly<Record<string, string>>): SpecificationFacts {
  const facts: SpecificationFacts = { requirements: 0, scenarios: new Map(), errors: [] };
  for (const [capability, text] of Object.entries(specs)) {
    const blocks = text.split(SpecificationCheck.Requirement).slice(1);
    const titles = new Set<string>();
    for (const block of blocks) {
      inspectRequirement(capability, block, titles, facts);
    }
  }
  return facts;
}

function inspectRequirement(
  capability: string,
  block: string,
  titles: Set<string>,
  facts: SpecificationFacts,
): void {
  const title = block.split(DocumentCheck.Line)[0] ?? DocumentCheck.Empty;
  if (titles.has(title))
    facts.errors.push(
      specificationFinding(capability, SpecificationReason.DuplicateRequirement, title),
    );
  titles.add(title);
  facts.requirements++;
  const body = block.split(SpecificationCheck.Scenario)[0] ?? DocumentCheck.Empty;
  if (!SpecificationCheck.Required.test(body))
    facts.errors.push(specificationFinding(capability, SpecificationReason.MissingRequired, title));
  inspectScenarios(capability, title, block, facts);
}
