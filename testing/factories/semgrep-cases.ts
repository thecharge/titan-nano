import { expect } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ProcessIo, SemgrepRun } from "@titan/constants";
import { SemgrepReportSchema } from "@titan/types";
import { semgrepCommand } from "../../tooling/scripts/check-sast.ts";
import { readOutput } from "../../tooling/scripts/hook-process.ts";

const semgrepInsecure = [
  ["eval", "eval(input);"],
  ["function constructor", "new Function(input)();"],
  [
    "shell interpolation",
    ['import { execSync } from "node:child_process";\nexecSync(`ls ', "$", "{input}`);"].join(""),
  ],
  ["html write", "element.innerHTML = input;"],
  ["document write", "document.write(input);"],
  ["md5", 'createHash("md5");'],
  ["sha1", 'createHash("sha1");'],
  ["sql interpolation", ["database.unsafe(`SELECT ", "$", "{input}`);"].join("")],
  ["aliased eval", "const run = globalThis.eval;"],
  ["window eval", "window.eval(input);"],
  ["string timer", 'setTimeout("run()", 1);'],
  ["child process concatenation", 'import cp from "node:child_process";\ncp.exec("ls " + input);'],
  ["shell argument", 'import { spawn } from "node:child_process";\nspawn("sh", ["-c", input]);'],
  ["outer html", "element.outerHTML = input;"],
  ["adjacent html", 'element.insertAdjacentHTML("beforeend", input);'],
  ["bracket html", 'element["innerHTML"] = input;'],
  ["document writeln", "document.writeln(input);"],
  ["namespace md5", 'crypto.createHash("md5");'],
  ["upper case md5", 'createHash("MD5");'],
  ["sql concatenation", 'database.unsafe("SELECT " + input);'],
  ["query concatenation", 'database.query("SELECT " + input);'],
  ["sql in variable", ["const text = `SELECT ", "$", "{input}`;\ndatabase.unsafe(text);"].join("")],
  ["bracket eval", 'globalThis["eval"](input);'],
  ["template timer", ["setTimeout(`alert(", "$", "{input})`, 10);"].join("")],
  [
    "execFile shell",
    'import { execFile } from "node:child_process";\nexecFile("sh", ["-c", input]);',
  ],
  [
    "spawn shell option",
    'import { spawn } from "node:child_process";\nspawn(input, { shell: true });',
  ],
  ["spawnSync shell", 'import cp from "node:child_process";\ncp.spawnSync("sh", ["-c", input]);'],
  ["set html unsafe", "element.setHTMLUnsafe(input);"],
  ["contextual fragment", "range.createContextualFragment(input);"],
  ["assigned html", "Object.assign(element, { innerHTML: input });"],
  ["bracket adjacent html", 'element["insertAdjacentHTML"]("beforeend", input);'],
  ["hash in variable", 'const name = "md5";\ncrypto.createHash(name);'],
  ["subtle sha1", 'crypto.subtle.digest("SHA-1", input);'],
  ["rsa sha1", 'createHash("RSA-SHA1");'],
  ["sql join", 'database.query(["SELECT ", input].join(""));'],
  ["sql replace", 'database.query("SELECT $1".replace("$1", input));'],
  ["sql helper", "database.query(build(input));"],
  ["sql raw template", ["database.query(String.raw`SELECT ", "$", "{input}`);"].join("")],
  ["sql format", 'database.query(format("SELECT %s", input));'],
  [
    "dynamic import shell",
    'const cp = await import("node:child_process");\ncp.exec("ls " + input);',
  ],
  ["cast string timer", "setTimeout(input as any, 10);"],
  ["string parameter sql", "const run = (db: any, id: string) => db.unsafe(id);"],
  [
    "flag combined shell",
    'import { spawn } from "node:child_process";\nspawn("sh", ["-ec", input]);',
  ],
  ["node eval flag", 'import { spawn } from "node:child_process";\nspawn("node", ["-e", input]);'],
  ["bun spawn shell", 'Bun.spawn(["sh", "-c", input]);'],
  [
    "promisified exec",
    'import { promisify } from "node:util";\nimport { exec } from "node:child_process";\nconst run = promisify(exec);',
  ],
  [
    "shell argument variable",
    'import { execFile } from "node:child_process";\nexecFile("sh", args);',
  ],
  ["iframe srcdoc", "frame.srcdoc = input;"],
  ["reflect html", 'Reflect.set(element, "innerHTML", input);'],
  ["exec command html", 'document.execCommand("insertHTML", false, input);'],
  ["pbkdf2 sha1", 'import { pbkdf2Sync } from "node:crypto";\npbkdf2Sync(a, b, 1000, 20, "sha1");'],
  ["destructured subtle sha1", 'const { subtle } = crypto;\nsubtle.digest("SHA-1", input);'],
  ["crypto js md5", "CryptoJS.MD5(input);"],
  ["md4", "createHash('md4');"],
  ["sql exec concatenation", 'database.exec("delete from t where id=" + id);'],
  ["prisma unsafe", 'prisma.$queryRawUnsafe("select " + id);'],
  ["request body sql", "database.query(req.body.sql);"],
  ["string parameter timer", "const run = (code: string) => setTimeout(code, 10);"],
  ["constructor chain", "value.constructor.constructor(input)();"],
  [
    "python minor interpreter",
    'import { spawn } from "node:child_process";\nspawn("python3.12", ["-c", input]);',
  ],
  ["deno eval", 'Deno.run({ cmd: ["deno", "eval", input] });'],
  [
    "docker exec shell",
    'import { spawn } from "node:child_process";\nspawn("docker", ["exec", "c", "sh", "-c", input]);',
  ],
  [
    "shell option variable",
    'import { spawn } from "node:child_process";\nspawn(input, [], { shell: "/bin/bash" });',
  ],
  ["data url import", 'await import("data:text/javascript," + input);'],
  ["script element text", 'const el = document.createElement("script");\nel.text = input;'],
  ["string cast timer", "setTimeout(String(input), 10);"],
  ["crypto sign sha1", 'crypto.sign("sha1", data, key);'],
  ["hkdf sha1", 'hkdf("sha1", key, salt, info, 16, done);'],
  ["bun hasher md5", 'new Bun.CryptoHasher("md5");'],
  ["forge sha1", "forge.md.sha1.create();"],
  ["algorithm option md5", 'hash(value, { algorithm: "md5" });'],
  ["md5 library call", "MD5(input);"],
  ["spark md5", "SparkMD5.hash(input);"],
  [
    "private field sql",
    'class A { #db: any; run(id: string) { return this.#db.query("select " + id); } }',
  ],
  ["optional chain sql", 'db?.query("select * from t where id=" + id);'],
  ["entity manager sql", 'entityManager.query("select " + id);'],
  ["promise connection sql", 'conn.promise().query("select " + id);'],
  ["database get sql", 'db.get("select * from t where id=" + id);'],
  ["shell option with extra keys", 'spawn("ls", [input], { shell: true, stdio: "inherit" });'],
  ["execFile shell option callback", 'execFile("ls", [input], { shell: true }, () => {});'],
  ["eval call", "eval.call(null, input);"],
  ["prototype constructor call", "Function.prototype.constructor.call(null, input)();"],
  ["jquery concatenated markup", 'jQuery("<div>" + input + "</div>").appendTo("body");'],
  ["windows shell flags", 'spawn("cmd.exe", ["/d", "/s", "/c", input]);'],
  ["jquery variable html", "$el.html(input);"],
  ["subtle verify sha1", 'crypto.subtle.verify({ name: "HMAC", hash: "SHA-1" }, key, sig, data);'],
  ["template algorithm name", ["createHash(`md", "$", "{5}`);"].join("")],
  [
    "update statement template",
    ["client.query(`update users set name='", "$", "{input}' where id=1`);"].join(""),
  ],
] as const;

const semgrepSafe = [
  'createHash("sha256");',
  'Bun.spawn(["git", "status"]);',
  "database.unsafe(statement, [input]);",
  "element.textContent = input;",
  "database.unsafe(Statements.read, [input + 1]);",
  "const match = /a/.exec(input);",
  'database.query("select 1 " + "from t");',
  "bus.execute(command);",
  "registry.query(key);",
  'database.prepare("select * from t where id = ?").all(id);',
  "queue.all(name);",
  'database.query({ text: "select * from t where name = $1", values: [name] });',
  'database.query(["select a", "from t where id = $1"].join(" "), [id]);',
  'spawn("git", ["-c", "core.pager=cat", "log"]);',
] as const;

export const semgrepRejectedCases = semgrepInsecure.map(([name], index) => [name, index] as const);
export const semgrepAcceptedCases = semgrepSafe.map(
  (source, index) => [source, semgrepInsecure.length + index] as const,
);
const semgrepSources = [...semgrepInsecure.map(([, source]) => source), ...semgrepSafe];

async function semgrepFindings(directory: string, root: string, files: readonly string[]) {
  const command = semgrepCommand(root, [SemgrepRun.jsonFlag, ...files]);
  const scanner = Bun.spawn(command, {
    cwd: directory,
    stdout: ProcessIo.Pipe,
    stderr: ProcessIo.Inherit,
  });
  try {
    const output = await readOutput(scanner.stdout);
    const report = SemgrepReportSchema.parse(JSON.parse(output));
    const status = await scanner.exited;
    expect(status).toBe(report.results.length ? SemgrepRun.findingsExit : 0);

    const scanned = new Set(report.paths.scanned.map((path) => resolve(directory, path)));
    expect(scanned).toEqual(new Set(files));
    const findings = new Set(report.results.map(({ path }) => resolve(directory, path)));
    expect([...findings].every((file) => scanned.has(file))).toBe(true);
    return findings;
  } finally {
    if (scanner.exitCode === null) scanner.kill();
    await scanner.exited;
  }
}

export async function scanSemgrepFixtures(root: string): Promise<boolean[]> {
  const directory = await mkdtemp(join(tmpdir(), "titan-semgrep-"));
  try {
    const files: string[] = [];
    for (const [index, source] of semgrepSources.entries()) {
      const file = join(directory, `sample-${index}.ts`);
      await writeFile(file, Buffer.from(source));
      files.push(file);
    }
    const findings = await semgrepFindings(directory, root, files);
    return files.map((file) => findings.has(file));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
