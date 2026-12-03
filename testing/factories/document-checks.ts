import { inspectPlainText } from "../../tooling/scripts/plain-text.ts";
import { inspectSpecificationInput } from "../../tooling/scripts/specification-input.ts";

export function plainTextFindings(text: string, tasks: string[] | null = null) {
  return inspectPlainText(text, "input.md", tasks ? new Set(tasks) : null).map((finding) => ({
    kind: finding.kind,
    line: finding.line,
  }));
}

export function specificationCheck(input: unknown, expected?: string) {
  const errors = inspectSpecificationInput(input);
  return expected ? errors.some((error) => error.includes(expected)) : errors.length === 0;
}

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { withTemporaryDirectory } from "@titan/test-framework/files";
import { runPlainCheck } from "../../tooling/scripts/check-plain.ts";
import { checkSpecifications } from "../../tooling/scripts/check-specs.ts";

export function documentTreeCheck(
  files: Record<string, string>,
  specification: boolean,
  inputs: string[] = ["."],
) {
  return withTemporaryDirectory(async (root) => {
    for (const [file, text] of Object.entries(files)) {
      await mkdir(dirname(join(root, file)), { recursive: true });
      await writeFile(join(root, file), Buffer.from(text));
    }
    const reports: string[] = [];
    const report = (message: string) => reports.push(message);
    const code = specification
      ? await checkSpecifications(root, report)
      : await runPlainCheck(
          inputs.map((input) => join(root, input)),
          report,
        );
    return {
      code,
      noProductTests: specification
        ? reports.includes("Specification check only; no product tests ran.")
        : null,
    };
  });
}
