import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const semgrepInsecure = [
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
] as const;

export const semgrepSafe = [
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
] as const;

export async function semgrepFixture(source: string): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "titan-semgrep-"));
  await writeFile(join(directory, "sample.ts"), source);
  return directory;
}
