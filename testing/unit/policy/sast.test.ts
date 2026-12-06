import { expect, test } from "bun:test";
import { SastRule } from "@titan/constants";
import { sastViolation } from "@titan/messages";
import { checkSast, inspectSast } from "../../../tooling/scripts/check-sast.ts";

const safeCases = [
  { name: "parameterized sql and sha256", source: 'createHash("sha256"); db.unsafe(sql, [id]);' },
  { name: "safe spawn array", source: 'Bun.spawn(["git", "status"]);' },
  { name: "strict tls verification", source: "const tls = { rejectUnauthorized: true };" },
];

const insecureCases = [
  { name: "eval call", source: 'eval("1+1");', rule: SastRule.CodeEval },
  { name: "Function constructor", source: 'new Function("return 1");', rule: SastRule.CodeEval },
  {
    name: "TLS verification bypass",
    source: "const tls = { rejectUnauthorized: false };",
    rule: SastRule.CodeTls,
  },
  { name: "weak md5 hash", source: 'createHash("md5");', rule: SastRule.CodeHash },
  { name: "document.write sink", source: 'document.write("<p>x</p>");', rule: SastRule.CodeDom },
  { name: "shell exec call", source: 'execSync("ls " + input);', rule: SastRule.CodeShell },
  {
    name: "interpolated SQL",
    source: ["db.unsafe(`SELECT * FROM t WHERE id = $", "{id}`);"].join(""),
    rule: SastRule.CodeSql,
  },
];

test.each(safeCases)("accepts safe pattern: $name", ({ source }) => {
  expect(inspectSast(source)).toEqual([]);
});

test.each(insecureCases)("rejects insecure SAST pattern: $name", ({ source, rule }) => {
  const findings = inspectSast(source);
  expect(findings.map((entry) => entry.rule)).toContain(rule);
});

test("passes SAST scan across owned repository sources", async () => {
  expect(sastViolation("src/example.ts", 12, SastRule.CodeShell)).toContain(SastRule.CodeShell);
  const errors: string[] = [];
  const infos: string[] = [];
  const status = await checkSast(
    undefined,
    (line) => errors.push(line),
    (line) => infos.push(line),
  );
  expect(status).toBe(0);
  expect(errors).toEqual([]);
  expect(infos[0]).toContain("SAST scan passed");
});
