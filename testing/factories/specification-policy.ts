import { SpecificationCheck } from "@titan/constants";
import { SpecificationMessage, SpecificationReason } from "@titan/messages";
import { specificationFixture } from "./documents.ts";

const pending = specificationFixture();
const complete = specificationFixture(true);
const header = SpecificationCheck.RowFields.join("\t");
const row = "storage\tStore records\tWrite a record\t1.1\tlocal\tintegration\tpending";

export const validSpecificationPolicyCases = [
  { name: "pending", input: pending },
  { name: "complete", input: complete },
  {
    name: "named-scenario",
    input: { ...pending, tasks: `${pending.tasks}\nCheck scenario "Write a record".` },
  },
  {
    name: "known-reference",
    input: {
      ...pending,
      design: "Read spec source-records.",
      proposal: `${pending.proposal}\n- \`source-records\`: Keep source facts.`,
      specs: { ...pending.specs, "source-records": pending.specs.storage },
      acceptance: `${pending.acceptance + row.replace("storage\t", "source-records\t")}\n`,
    },
  },
];

function changedMapping(column: number, value: string) {
  return {
    ...pending,
    acceptance:
      header +
      "\n" +
      row
        .split("\t")
        .map((field, index) => (index === column ? value : field))
        .join("\t") +
      "\n",
  };
}

export const invalidSpecificationPolicyCases = [
  {
    name: "missing-map",
    input: { ...pending, acceptance: "" },
    reason: SpecificationMessage.MissingMap,
  },
  {
    name: "wrong-header",
    input: { ...pending, acceptance: `wrong\n${row}` },
    reason: SpecificationMessage.AcceptanceHeader,
  },
  {
    name: "duplicate-header",
    input: { ...pending, acceptance: `${header.replace("scenario", "task")}\n${row}` },
    reason: SpecificationMessage.AcceptanceHeader,
  },
  {
    name: "empty-row-field",
    input: changedMapping(1, ""),
    reason: SpecificationMessage.AcceptanceRow,
  },
  {
    name: "extra-row-field",
    input: { ...pending, acceptance: `${pending.acceptance.trimEnd()}\textra\n` },
    reason: SpecificationMessage.AcceptanceRow,
  },
  {
    name: "duplicate-map",
    input: { ...pending, acceptance: `${pending.acceptance + row}\n` },
    reason: SpecificationReason.DuplicateMapping,
  },
  {
    name: "unknown-scenario",
    input: changedMapping(2, "Absent scenario"),
    reason: SpecificationReason.UnknownScenario,
  },
  {
    name: "wrong-requirement",
    input: changedMapping(1, "Absent requirement"),
    reason: SpecificationReason.RequirementMismatch,
  },
  { name: "unknown-task", input: changedMapping(3, "9.9"), reason: SpecificationReason.AbsentTask },
  {
    name: "wrong-stage",
    input: changedMapping(4, "production"),
    reason: SpecificationReason.Stage,
  },
  { name: "wrong-level", input: changedMapping(5, "unchecked"), reason: SpecificationReason.Level },
  {
    name: "wrong-status",
    input: changedMapping(6, "accepted"),
    reason: SpecificationReason.Status,
  },
  {
    name: "closed-pending-task",
    input: { ...pending, tasks: complete.tasks },
    reason: SpecificationReason.CompletedPending,
  },
  {
    name: "unmapped-scenario",
    input: { ...pending, acceptance: `${header}\n` },
    reason: SpecificationReason.MissingMapping,
  },
  {
    name: "duplicate-task",
    input: { ...pending, tasks: `${pending.tasks}\n${pending.tasks}` },
    reason: SpecificationMessage.DuplicateTask,
  },
  {
    name: "unknown-named-scenario",
    input: { ...pending, tasks: `${pending.tasks}\nCheck scenario "Absent scenario".` },
    reason: SpecificationReason.NamedScenario,
  },
  {
    name: "missing-capability",
    input: { ...pending, proposal: "- `other-storage`: Store records." },
    reason: SpecificationReason.Capabilities,
  },
  {
    name: "absent-design-reference",
    input: { ...pending, design: "Read spec absent-source." },
    reason: SpecificationReason.AbsentSpec,
  },
  {
    name: "absent-proposal-reference",
    input: { ...pending, proposal: `${pending.proposal}\nRead spec absent-source.` },
    reason: SpecificationReason.AbsentSpec,
  },
  {
    name: "duplicate-requirement",
    input: { ...pending, specs: { storage: pending.specs.storage + pending.specs.storage } },
    reason: SpecificationReason.DuplicateRequirement,
  },
  {
    name: "duplicate-scenario",
    input: {
      ...pending,
      specs: {
        storage:
          pending.specs.storage +
          pending.specs.storage.slice(pending.specs.storage.indexOf("#### Scenario:")),
      },
    },
    reason: SpecificationReason.DuplicateScenario,
  },
  {
    name: "no-required-word",
    input: { ...pending, specs: { storage: pending.specs.storage.replace("SHALL", "can") } },
    reason: SpecificationReason.MissingRequired,
  },
  {
    name: "no-scenario",
    input: {
      ...pending,
      specs: { storage: pending.specs.storage.split("#### Scenario:")[0] ?? "" },
    },
    reason: SpecificationReason.MissingScenario,
  },
  {
    name: "no-when",
    input: { ...pending, specs: { storage: pending.specs.storage.replace("**WHEN**", "When") } },
    reason: SpecificationReason.MissingConditions,
  },
  {
    name: "no-then",
    input: { ...pending, specs: { storage: pending.specs.storage.replace("**THEN**", "Then") } },
    reason: SpecificationReason.MissingConditions,
  },
];
