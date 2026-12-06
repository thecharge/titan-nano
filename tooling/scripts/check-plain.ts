import { lstat } from "node:fs/promises";
import { basename, dirname, join, resolve, sep } from "node:path";
import { DocumentCheck } from "@titan/constants";
import {
  documentCheckInput,
  documentCheckLimit,
  documentNotFile,
  plainFinding,
  plainSummary,
} from "@titan/messages";
import type { DocumentReader, HookReporter, PlainResult } from "@titan/types";
import { documentReader } from "./document-reader.ts";
import { inspectPlainText } from "./plain-text.ts";

async function* documents(input: string): AsyncGenerator<string> {
  const metadata = await lstat(input);
  if (metadata.isFile()) {
    yield input;
    return;
  }
  if (!metadata.isDirectory()) throw new Error(documentNotFile);
  const glob = new Bun.Glob(DocumentCheck.Glob);
  for await (const name of glob.scan({ cwd: input, onlyFiles: true, followSymlinks: false })) {
    if (resolve(input, name).split(sep).includes(DocumentCheck.Research)) continue;
    yield join(input, name);
  }
}

async function taskIds(path: string, read: DocumentReader): Promise<Set<string> | null> {
  if (basename(path) === DocumentCheck.Tasks) return null;
  let directory = dirname(resolve(path));
  for (let depth = 0; depth < DocumentCheck.TaskAncestors; depth++) {
    const task = join(directory, DocumentCheck.Tasks);
    if (await Bun.file(task).exists()) {
      const text = await read(task);
      return new Set(
        [...text.matchAll(DocumentCheck.TaskIds)]
          .map((match) => match[1])
          .filter((id) => id !== undefined),
      );
    }
    directory = dirname(directory);
  }
  return null;
}

async function checkPlainDocuments(inputs: readonly string[]): Promise<PlainResult> {
  if (!inputs.length) throw new Error(documentCheckInput);
  const result: PlainResult = { files: 0, findings: [] };
  const read = documentReader();
  for (const input of inputs) {
    await checkInput(input, read, result);
  }
  return result;
}

async function checkInput(input: string, read: DocumentReader, result: PlainResult): Promise<void> {
  for await (const file of documents(input)) {
    if (result.files >= DocumentCheck.Files) throw new Error(documentCheckLimit);
    const content = await read(file);
    result.files++;
    result.findings.push(...inspectPlainText(content, file, await taskIds(file, read)));
  }
}

export async function runPlainCheck(
  inputs: readonly string[],
  report: HookReporter = console.log,
): Promise<number> {
  const result = await checkPlainDocuments(inputs);
  for (const item of result.findings)
    report(plainFinding(item.kind, item.file, item.line, item.detail));
  report(plainSummary(result.files, result.findings.length));
  return result.findings.length ? 1 : 0;
}

if (import.meta.main) process.exitCode = await runPlainCheck(process.argv.slice(2));
