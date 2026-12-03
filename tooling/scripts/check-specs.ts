import { opendir } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { Development, DocumentCheck, HookFile, SpecificationCheck } from "@titan/constants";
import {
  documentCheckLimit,
  SpecificationMessage,
  specificationChecking,
  specificationFailure,
  specificationSummary,
} from "@titan/messages";
import type { DocumentReader, HookReporter, SpecificationInput } from "@titan/types";
import { runPlainCheck } from "./check-plain.ts";
import { documentReader } from "./document-reader.ts";
import { inspectSpecificationInput } from "./specification-input.ts";
import { inspectSpecifications } from "./specification-text.ts";

async function* changeDirectories(directory: string): AsyncGenerator<string> {
  for await (const entry of await opendir(directory)) {
    if (!entry.isDirectory()) continue;
    const path = join(directory, entry.name);
    if (entry.name === SpecificationCheck.Archive) yield* changeDirectories(path);
    else if (await Bun.file(join(path, SpecificationCheck.Proposal)).exists()) yield path;
  }
}

async function readChange(path: string, read: DocumentReader): Promise<SpecificationInput> {
  const specs: Record<string, string> = {};
  const directory = join(path, SpecificationCheck.Specs);
  for await (const file of new Bun.Glob(SpecificationCheck.Glob).scan({
    cwd: directory,
    onlyFiles: true,
    followSymlinks: false,
  }))
    specs[basename(dirname(file))] = await read(join(directory, file));
  return {
    name: basename(path),
    proposal: await read(join(path, SpecificationCheck.Proposal)),
    design: await read(join(path, SpecificationCheck.Design)),
    tasks: await read(join(path, DocumentCheck.Tasks)),
    specs,
    acceptance: (await Bun.file(join(path, SpecificationCheck.Acceptance)).exists())
      ? await read(join(path, SpecificationCheck.Acceptance))
      : DocumentCheck.Empty,
  };
}

export async function checkSpecifications(
  root = resolve(import.meta.dir, HookFile.RepositoryRoot),
  report: HookReporter = console.log,
): Promise<number> {
  const read = documentReader();
  let failed = false;
  let count = 0;
  for await (const path of changeDirectories(join(root, SpecificationCheck.Changes))) {
    if (++count > DocumentCheck.Files) throw new Error(documentCheckLimit);
    const input = await readChange(path, read);
    report(specificationChecking(input.name));
    const errors = inspectSpecificationInput(input);
    for (const error of errors) report(specificationFailure(error));
    const facts = inspectSpecifications(input.specs);
    report(
      specificationSummary(
        Object.keys(input.specs).length,
        facts.requirements,
        facts.scenarios.size,
        [...input.tasks.matchAll(SpecificationCheck.Task)].length,
        errors.length,
      ),
    );
    failed ||= errors.length > 0;
  }
  const writing = await runPlainCheck([join(root, Development.Specs)], report);
  report(SpecificationMessage.Only);
  return failed || writing !== 0 ? 1 : 0;
}

if (import.meta.main) process.exitCode = await checkSpecifications();
