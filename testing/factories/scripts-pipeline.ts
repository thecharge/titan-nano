import { createHash } from "node:crypto";
import { CatalogKind, OperationName, ScriptExecutionOperations } from "@titan/constants";
import { ScriptExecutionResultSchema, ScriptProfilesResultSchema } from "@titan/types";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

const sqlQueryCode =
  "SELECT name, score FROM (VALUES ('alpha', 10), ('beta', 20)) AS t(name, score) ORDER BY name";

const pythonTransformCode = [
  "import json, os, sys",
  "rows = json.loads(sys.stdin.read())",
  "csv_out = '\\n'.join(['name,score'] + [f\"{r['name']},{r['score']}\" for r in rows])",
  "psv_out = '\\n'.join(['name|score'] + [f\"{r['name']}|{r['score']}\" for r in rows])",
  "tsv_out = '\\n'.join(['name\\tscore'] + [f\"{r['name']}\\t{r['score']}\" for r in rows])",
  "print(json.dumps({'csv': csv_out, 'psv': psv_out, 'tsv': tsv_out, 'hasSecretEnv': 'TITAN_DATABASE_URL' in os.environ}, sort_keys=True))",
].join("\n");

export async function sqlToPythonPipelineJourney() {
  return usingDelivery(async (fixture) => {
    const profilesReply = await fixture.client.callTool({
      name: "scripts_profiles",
      arguments: {},
    });
    const profiles = ScriptProfilesResultSchema.parse(profilesReply.structuredContent).result;
    const sqlItem = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.script,
          schemaVersion: 1,
          title: "Extract metrics SQL",
          instructions: "Select deterministic test rows",
          language: "sql",
          code: sqlQueryCode,
        },
      })
    ).result;
    const pyItem = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.script,
          schemaVersion: 1,
          title: "Format CSV PSV TSV",
          instructions: "Convert JSON rows to delimited outputs",
          language: "python",
          code: pythonTransformCode,
        },
      })
    ).result;
    const tsItem = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.script,
          schemaVersion: 1,
          title: "Echo TS script",
          instructions: "Uppercase input",
          language: "typescript",
          code: "const text = await Bun.stdin.text(); console.log(text.trim().toUpperCase());",
        },
      })
    ).result;
    const sqlExecKey = crypto.randomUUID();
    const sqlExecReply = await fixture.client.callTool({
      name: "scripts_execute",
      arguments: {
        requestKey: sqlExecKey,
        scriptId: sqlItem.id,
        revision: sqlItem.revision,
      },
    });
    const sqlRun = ScriptExecutionResultSchema.parse(sqlExecReply.structuredContent).result;
    const sqlReplay = (
      await fixture.sdk.call(ScriptExecutionOperations.execute, {
        requestKey: sqlExecKey,
        scriptId: sqlItem.id,
        revision: sqlItem.revision,
      })
    ).result;
    const pyRun = (
      await fixture.sdk.call(ScriptExecutionOperations.execute, {
        requestKey: crypto.randomUUID(),
        scriptId: pyItem.id,
        revision: pyItem.revision,
        stdinText: sqlRun.stdout,
      })
    ).result;
    const parsed = JSON.parse(pyRun.stdout);
    const tsRun = (
      await fixture.sdk.call(ScriptExecutionOperations.execute, {
        requestKey: crypto.randomUUID(),
        scriptId: tsItem.id,
        revision: tsItem.revision,
        stdinText: "titan-v2",
      })
    ).result;
    const history = (
      await fixture.sdk.call(ScriptExecutionOperations.history, { scriptId: pyItem.id })
    ).result;
    const outsiderRun = await codeOf(
      fixture.outsiderSdk.call(ScriptExecutionOperations.execute, {
        requestKey: crypto.randomUUID(),
        scriptId: pyItem.id,
        revision: pyItem.revision,
      }),
    );
    return {
      languages: profiles.map((entry) => entry.language),
      allAvailable: profiles.every((entry) => entry.available),
      sqlStatus: sqlRun.status,
      sqlShaMatches: sqlRun.outputSha256 === sha256(sqlRun.stdout),
      sqlReplaySame: sqlReplay.id === sqlRun.id,
      pyStatus: pyRun.status,
      pyShaMatches: pyRun.outputSha256 === sha256(pyRun.stdout),
      csv: parsed.csv,
      psv: parsed.psv,
      tsv: parsed.tsv,
      secretLeaked: parsed.hasSecretEnv,
      tsStdout: tsRun.stdout.trim(),
      historyCount: history.length,
      outsiderRun,
    };
  });
}

export async function scriptExecutionGuardsJourney() {
  return usingDelivery(async (fixture) => {
    const writeSql = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.script,
          schemaVersion: 1,
          title: "Forbidden SQL write",
          instructions: "Attempt write",
          language: "sql",
          code: "DELETE FROM titan_workspace",
        },
      })
    ).result;
    const badSql = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.script,
          schemaVersion: 1,
          title: "Invalid SQL syntax",
          instructions: "Broken select",
          language: "sql",
          code: "SELECT * FROM nonexistent_titan_table_xyz",
        },
      })
    ).result;
    const failPy = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.script,
          schemaVersion: 1,
          title: "Failing Python",
          instructions: "Exit 2",
          language: "python",
          code: "import sys; sys.stderr.write('boom'); sys.exit(2)",
        },
      })
    ).result;
    const slowPy = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.script,
          schemaVersion: 1,
          title: "Slow Python",
          instructions: "Sleep past timeout",
          language: "python",
          code: "import time; time.sleep(2)",
        },
      })
    ).result;
    const missingTool = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.script,
          schemaVersion: 1,
          title: "Cobol draft",
          instructions: "Author draft without toolchain",
          language: "cobol",
          code: "DISPLAY 'HELLO'",
        },
      })
    ).result;
    const skillItem = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.skill,
          title: "Not a script",
          instructions: "Skill text",
          dependencies: [],
        },
      })
    ).result;
    const writeRun = (
      await fixture.sdk.call(ScriptExecutionOperations.execute, {
        requestKey: crypto.randomUUID(),
        scriptId: writeSql.id,
        revision: writeSql.revision,
      })
    ).result;
    const badSqlRun = (
      await fixture.sdk.call(ScriptExecutionOperations.execute, {
        requestKey: crypto.randomUUID(),
        scriptId: badSql.id,
        revision: badSql.revision,
      })
    ).result;
    const failKey = crypto.randomUUID();
    const failRun = (
      await fixture.sdk.call(ScriptExecutionOperations.execute, {
        requestKey: failKey,
        scriptId: failPy.id,
        revision: failPy.revision,
      })
    ).result;
    const slowRun = (
      await fixture.sdk.call(ScriptExecutionOperations.execute, {
        requestKey: crypto.randomUUID(),
        scriptId: slowPy.id,
        revision: slowPy.revision,
        timeoutMs: 120,
      })
    ).result;
    const missingRun = (
      await fixture.sdk.call(ScriptExecutionOperations.execute, {
        requestKey: crypto.randomUUID(),
        scriptId: missingTool.id,
        revision: missingTool.revision,
      })
    ).result;
    const notScriptErr = await codeOf(
      fixture.sdk.call(ScriptExecutionOperations.execute, {
        requestKey: crypto.randomUUID(),
        scriptId: skillItem.id,
        revision: skillItem.revision,
      }),
    );
    const digestConflict = await codeOf(
      fixture.sdk.call(ScriptExecutionOperations.execute, {
        requestKey: failKey,
        scriptId: failPy.id,
        revision: failPy.revision,
        stdinText: "different",
      }),
    );
    return {
      writeStatus: writeRun.status,
      writeStderr: writeRun.stderr,
      badSqlStatus: badSqlRun.status,
      failStatus: failRun.status,
      failExitCode: failRun.exitCode,
      failStderr: failRun.stderr,
      slowStatus: slowRun.status,
      missingStatus: missingRun.status,
      notScriptErr,
      digestConflict,
    };
  });
}
