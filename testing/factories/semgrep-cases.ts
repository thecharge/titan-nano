import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const semgrepInsecure = [
  ["eval", "eval(input);"],
  ["function constructor", "new Function(input)();"],
  ["shell interpolation", ["execSync(`ls ", "$", "{input}`);"].join("")],
  ["html write", "element.innerHTML = input;"],
  ["document write", "document.write(input);"],
  ["md5", 'createHash("md5");'],
  ["sha1", 'createHash("sha1");'],
  ["sql interpolation", ["database.unsafe(`SELECT ", "$", "{input}`);"].join("")],
] as const;

export const semgrepSafe = [
  'createHash("sha256");',
  'Bun.spawn(["git", "status"]);',
  "database.unsafe(statement, [input]);",
  "element.textContent = input;",
] as const;

export async function semgrepFixture(source: string): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "titan-semgrep-"));
  await writeFile(join(directory, "sample.ts"), source);
  return directory;
}
