export const plainDocumentCases = [
  { text: "Titan stores revisions in PostgreSQL.", findings: 0 },
  { text: "Run `titan check-config`. Read task 1.1.", findings: 0 },
  { text: "Titan seamlessly stores revisions.", findings: 1 },
  { text: "Read task 9.9.", findings: 1 },
  { text: "word ".repeat(31), findings: 1 },
  { text: "F-01 this code replaces the subject.", findings: 1 },
];

export const documentLinkCases = [
  { text: "# Local guide\n[Guide](#local-guide)", findings: 0 },
  { text: "[API](https://example.com/api)", findings: 0 },
  { text: "[Guide](missing.md)", findings: 1 },
  { text: "[Outside](../private.md)", findings: 1 },
  { text: "[Code](javascript:alert)", findings: 1 },
  { text: "# Local guide\n[Guide](#absent)", findings: 1 },
];

export const missingDocument = async () => ({ exists: false });

export function specificationFixture(complete = false) {
  return {
    name: "test-storage",
    proposal: "- `storage`: Store checked records.",
    design: "Keep revisions in PostgreSQL.",
    tasks: complete ? "- [x] 1.1 Store a checked record." : "- [ ] 1.1 Store a checked record.",
    specs: {
      storage:
        "## ADDED Requirements\n\n### Requirement: Store records\n\nTitan SHALL store records.\n\n#### Scenario: Write a record\n\n- **WHEN** a caller writes a record\n- **THEN** Titan retains its revision\n",
    },
    acceptance:
      "capability\trequirement\tscenario\ttask\tstage\ttest_level\tstatus\nstorage\tStore records\tWrite a record\t1.1\tlocal\tintegration\t" +
      (complete ? "implemented" : "pending") +
      "\n",
  };
}

export const invalidSpecificationCases = [
  { ...specificationFixture(), acceptance: "" },
  { ...specificationFixture(), tasks: "- [x] 1.1 Store a checked record." },
];
