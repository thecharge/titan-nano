import { createHash, randomBytes } from "node:crypto";
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "../comparison");
const container = "titan-v2-compare-20261203-postgres-1";
const prefix = `copy-${randomBytes(8).toString("hex")}`;
const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const migration = await Bun.file(resolve(root, "provenance.sql")).text();
const start = migration.indexOf("CREATE FUNCTION product.comparison_accept_claim(");
const end = migration.indexOf("CREATE FUNCTION product.comparison_retract(", start);
if (start < 0 || end < 0) throw new Error("Missing bounded acceptance function");

async function sql(role: string, input: string): Promise<string> {
  const child = Bun.spawn(["docker", "exec", "-i", container, "psql", "-U", role, "-d", "comparison", "-X", "-qAt", "-v", "ON_ERROR_STOP=1"], {
    stdin: new Blob([input]), stdout: "pipe", stderr: "pipe",
  });
  const output = await new Response(child.stdout).text();
  const error = await new Response(child.stderr).text();
  if (await child.exited) throw new Error(error);
  return output.trim();
}

await sql("postgres", `SET ROLE stencil_data_owner; ${migration.slice(start, end).replace("CREATE FUNCTION", "CREATE OR REPLACE FUNCTION")}`);
await sql("postgres", "UPDATE identity.session SET expires_at=statement_timestamp()+interval '10 minutes' WHERE id='session' AND user_id='actor';");

async function admitted(input: string, role = "stencil_runtime"): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await sql("stencil_policy", `INSERT INTO guard.request_grants(token_hash,product_id,tenant_id,actor_id,session_id,session_version,membership_version,resource_prefix,permission,issued_at,expires_at) SELECT sha256(convert_to('${token}','UTF8')),'p','a','actor','session',session_version,membership_version,'kb','write',statement_timestamp(),statement_timestamp()+interval '5 seconds' FROM guard.resolve_direct_context('p','a','actor','session','kb','write');`);
  return sql(role, `BEGIN; SELECT guard.claim_grant('${token}'); ${input}; COMMIT;`);
}

const graph = "(SELECT revision FROM product.comparison_graphs WHERE product_id='p' AND tenant_id='a')";
const policy = "(SELECT policy_revision FROM product.comparison_graphs WHERE product_id='p' AND tenant_id='a')";
const context = quote(JSON.stringify({ domain: "copy-regression", subject: prefix, unit: "days", start: "2026-01-01", end: "2026-12-31", authority: "fixture" })) + "::jsonb";
await admitted(`SELECT product.comparison_graph_create('p','a'); SELECT product.comparison_policy_change('p','a',${policy},2)`);
const cases = [
  { name: "independent-sources", origins: ["one", "two"], bodies: ["first", "second"], expected: "yes" },
  { name: "second-independent-set", origins: ["three", "four"], bodies: ["third", "fourth"], expected: "yes" },
  { name: "copied-bytes", origins: ["one", "two"], bodies: ["first", "first"], expected: "no" },
  { name: "same-origin", origins: ["one", "one"], bodies: ["first", "second"], expected: "no" },
  { name: "overlapping-origin-and-digest", origins: ["one", "one", "two"], bodies: ["first", "second", "first"], expected: "no" },
];
const results = [];
for (const item of cases) {
  const identity = `${prefix}-${item.name}`;
  const sources = item.bodies.map((body, index) => ({ id: `${identity}-${index}`, body: `${identity}:${body}`, origin: `${identity}:${item.origins[index]}` }));
  await admitted(`SELECT product.comparison_node_put('p','a',${quote(identity)},'claim',convert_to('fixture candidate','UTF8'),${context});` + sources.map((source) => `SELECT product.comparison_node_put('p','a',${quote(source.id)},'source',convert_to(${quote(source.body)},'UTF8'),${context}); SELECT product.comparison_edge_put('p','a',${quote(source.id)},${quote(identity)});`).join("\n"));
  await admitted(sources.map((source) => `SELECT product.comparison_attest('p','a',${quote(identity)},${quote(source.id)},${quote(source.origin)},'support',0,${Buffer.byteLength(source.body)},sha256(convert_to(${quote(source.body)},'UTF8')),sha256(convert_to('synthetic structural review','UTF8')),${graph},${policy});`).join("\n"), "stencil_comparison_verifier");
  const actual = await admitted(`SELECT CASE WHEN product.comparison_accept_claim('p','a',${quote(identity)},${graph},${policy}) THEN 'yes' ELSE 'no' END`);
  results.push({ name: item.name, expected: item.expected, actual, passed: actual === item.expected });
}
const report = {
  schema_version: 1,
  scope: "TypeScript-controlled PostgreSQL connected-source regression",
  sources: { sql: digest(migration), runner: digest(await Bun.file(import.meta.path).text()) },
  cases: results,
  passed: results.every((item) => item.passed),
  limits: ["Owned disposable database only; explicit fixture session renewal for ten minutes.", "Synthetic source review labels test structure, not extraction quality or calibrated admission.", "This does not qualify the complete product, review history, or downstream invalidation."],
};
await Bun.write(resolve(root, "../provenance-copy-regression-local.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ passed: report.passed, cases: results }));
process.exitCode = report.passed ? 0 : 1;
