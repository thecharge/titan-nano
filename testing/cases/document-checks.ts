import { PlainFindingKind, SpecificationCheck } from "@titan/constants";
import { positive, rejected } from "@titan/test-factories";
import type { SpecificationInput } from "@titan/types";

const requirement =
  "### Requirement: Checked state\n\nTitan SHALL retain state.\n\n#### Scenario: Retained state\n\n- **WHEN** a process restarts\n- **THEN** the state remains\n";
const header = SpecificationCheck.RowFields.join("\t");
const row = "state\tChecked state\tRetained state\t1.1\tlocal\tintegration\tpending\n";
const input: SpecificationInput = {
  name: "example",
  proposal: "- `state`: Retained state.\n",
  design: "Use spec state.\n",
  tasks: "- [ ] 1.1 Check restart.\n",
  specs: { state: requirement },
  acceptance: `${header}\n${row}`,
};

export const plainTextCases = {
  positive: [
    positive(
      "plain text passes",
      ["Keep the prior revision. Read [the guide](docs/guide.md)."],
      [],
    ),
    positive(
      "verbatim material stays unchanged",
      ['```\nrobust\n```\n> seamless\nUse `efficient` and "optimal" and “properly”.'],
      [],
    ),
    positive("present task references pass", ["Run task 1.1.", ["1.1"]], []),
    positive("code ranges are references", ["F-01 to F-25 record findings."], []),
    positive("table cells have separate sentences", ["| Keep state. | Read history. |"], []),
    positive("inline URLs do not become words", ["Read https://example.test/a/b."], []),
  ],
  negative: [
    rejected(
      "vague claim fails",
      ["A robust service."],
      [{ kind: PlainFindingKind.Vague, line: 1 }],
    ),
    rejected(
      "long sentence fails",
      [Array.from({ length: 31 }, () => "word").join(" ")],
      [{ kind: PlainFindingKind.Long, line: 1 }],
    ),
    rejected(
      "unexplained code subject fails",
      ["F-01 asked for a change."],
      [{ kind: PlainFindingKind.Code, line: 1 }],
    ),
    rejected(
      "missing task reference fails",
      ["Run task 9.9.", ["1.1"]],
      [{ kind: PlainFindingKind.Number, line: 1 }],
    ),
    rejected(
      "capitalized vague claim fails",
      ["Clearly state follows."],
      [{ kind: PlainFindingKind.Vague, line: 1 }],
    ),
    rejected(
      "Unicode words count toward the limit",
      [Array.from({ length: 31 }, () => "résumé").join(" ")],
      [{ kind: PlainFindingKind.Long, line: 1 }],
    ),
  ],
};

export const specificationCheckCases = {
  positive: [
    positive("complete plan passes without product claim", [input], true),
    positive(
      "implemented mapping matches completed task",
      [
        {
          ...input,
          tasks: input.tasks.replace("[ ]", "[x]"),
          acceptance: input.acceptance.replace("pending", "implemented"),
        },
      ],
      true,
    ),
  ],
  negative: [
    rejected("missing map fails", [{ ...input, acceptance: "" }, "Missing acceptance map"], true),
    rejected(
      "missing scenario mapping fails",
      [{ ...input, acceptance: header }, "missing acceptance mapping"],
      true,
    ),
    rejected(
      "duplicate mapping fails",
      [{ ...input, acceptance: input.acceptance + row }, "duplicate acceptance mapping"],
      true,
    ),
    rejected(
      "unknown scenario fails",
      [
        { ...input, acceptance: input.acceptance.replace("Retained state", "Invented state") },
        "unknown acceptance scenario",
      ],
      true,
    ),
    rejected(
      "wrong requirement fails",
      [
        { ...input, acceptance: input.acceptance.replace("Checked state", "Wrong state") },
        "acceptance requirement mismatch",
      ],
      true,
    ),
    rejected(
      "absent task fails",
      [
        { ...input, acceptance: input.acceptance.replace("1.1", "999.1") },
        "acceptance map names absent task",
      ],
      true,
    ),
    rejected(
      "completed task cannot retain pending evidence",
      [
        { ...input, tasks: input.tasks.replace("[ ]", "[x]") },
        "completed task has pending scenario",
      ],
      true,
    ),
    rejected(
      "invalid stage fails",
      [
        { ...input, acceptance: input.acceptance.replace("local", "shipped") },
        "invalid acceptance stage",
      ],
      true,
    ),
    rejected(
      "invalid test tier fails",
      [
        { ...input, acceptance: input.acceptance.replace("integration", "assumed") },
        "invalid acceptance test level",
      ],
      true,
    ),
    rejected(
      "invalid evidence status fails",
      [
        { ...input, acceptance: input.acceptance.replace("pending", "passed") },
        "invalid acceptance status",
      ],
      true,
    ),
    rejected(
      "missing requirement verb fails",
      [{ ...input, specs: { state: requirement.replace("SHALL", "can") } }, "no SHALL/MUST"],
      true,
    ),
    rejected(
      "duplicate requirement fails",
      [{ ...input, specs: { state: requirement + requirement } }, "duplicate requirement"],
      true,
    ),
    rejected(
      "duplicate scenario fails",
      [{ ...input, specs: { state: requirement + requirement } }, "duplicate scenario"],
      true,
    ),
    rejected(
      "missing scenario condition fails",
      [
        { ...input, specs: { state: requirement.replace("**WHEN**", "After") } },
        "missing WHEN/THEN",
      ],
      true,
    ),
    rejected(
      "missing scenario fails",
      [
        { ...input, specs: { state: "### Requirement: Checked state\nTitan SHALL retain state." } },
        "no scenario",
      ],
      true,
    ),
    rejected(
      "duplicate task fails",
      [{ ...input, tasks: input.tasks + input.tasks }, "Duplicate task ids"],
      true,
    ),
    rejected(
      "unmapped capability fails",
      [{ ...input, proposal: "- `absent`: Missing.\n" }, "capability mismatch"],
      true,
    ),
    rejected(
      "unknown spec reference fails",
      [{ ...input, design: "Use spec missing-capability." }, "absent spec"],
      true,
    ),
    rejected(
      "unknown named scenario fails",
      [
        { ...input, tasks: '- [ ] 1.1 Check scenario "Invented".\n' },
        "task names an absent scenario",
      ],
      true,
    ),
    rejected(
      "missing map column fails",
      [
        { ...input, acceptance: input.acceptance.replace("test_level\t", "") },
        "Acceptance map has missing",
      ],
      true,
    ),
    rejected(
      "extra row fields fail",
      [{ ...input, acceptance: `${input.acceptance.trimEnd()}\textra\n` }, "invalid row width"],
      true,
    ),
    rejected(
      "legacy command inventory remains mandatory",
      [{ ...input, name: SpecificationCheck.Legacy }, "Missing CLI command task"],
      true,
    ),
    rejected(
      "legacy absent command fails",
      [
        {
          ...input,
          name: SpecificationCheck.Legacy,
          tasks: "- [ ] 2.2 Check its 1 subcommands\n  - `serve`\n- [ ] 2.3 Continue\n",
          specs: { state: `${requirement}\nUse \`titan dashboard\`.` },
        },
        "commands absent from CLI task",
      ],
      true,
    ),
    rejected(
      "legacy wrong count fails",
      [
        {
          ...input,
          name: SpecificationCheck.Legacy,
          tasks: "- [ ] 2.2 Check its 0 subcommands\n  - `serve`\n- [ ] 2.3 Continue\n",
        },
        "CLI task command count differs",
      ],
      true,
    ),
  ],
};

const change = "openspec/changes/example";
const changeFiles = {
  [`${change}/proposal.md`]: input.proposal,
  [`${change}/design.md`]: input.design,
  [`${change}/tasks.md`]: input.tasks,
  [`${change}/specs/state/spec.md`]: requirement,
  [`${change}/research/acceptance-map.tsv`]: input.acceptance,
};

export const documentTreeCases = {
  positive: [
    positive("TypeScript specification command checks real files", [changeFiles, true], {
      code: 0,
      noProductTests: true,
    }),
    positive(
      "archived changes stay in the check",
      [
        Object.fromEntries(
          Object.entries(changeFiles).map(([file, text]) => [
            file.replace("changes/example", "changes/archive/example"),
            text,
          ]),
        ),
        true,
      ],
      { code: 0, noProductTests: true },
    ),
    positive(
      "plain checker reads a directory",
      [{ "guide.md": "Keep the current state." }, false],
      { code: 0, noProductTests: null },
    ),
    positive(
      "plain checker resolves task references",
      [{ "tasks.md": input.tasks, "specs/state/spec.md": "Check task 1.1." }, false, ["specs"]],
      { code: 0, noProductTests: null },
    ),
  ],
  negative: [
    rejected(
      "missing map blocks the command",
      [
        Object.fromEntries(
          Object.entries(changeFiles).filter(([file]) => !file.endsWith("acceptance-map.tsv")),
        ),
        true,
      ],
      { code: 1, noProductTests: true },
    ),
    rejected(
      "invalid scenario blocks the command",
      [
        {
          ...changeFiles,
          [`${change}/specs/state/spec.md`]: requirement.replace("**WHEN**", "After"),
        },
        true,
      ],
      { code: 1, noProductTests: true },
    ),
    rejected(
      "document failure blocks specification acceptance",
      [{ ...changeFiles, [`${change}/design.md`]: "A robust service." }, true],
      { code: 1, noProductTests: true },
    ),
    rejected(
      "plain command reports vague prose",
      [{ "guide.md": "A robust service." }, false, ["guide.md"]],
      { code: 1, noProductTests: null },
    ),
    rejected(
      "plain command reports missing task",
      [{ "tasks.md": input.tasks, "guide.md": "Run task 9.9." }, false],
      { code: 1, noProductTests: null },
    ),
    rejected(
      "plain command reports excessive sentence length",
      [{ "guide.md": Array.from({ length: 31 }, () => "word").join(" ") }, false],
      { code: 1, noProductTests: null },
    ),
  ],
};
