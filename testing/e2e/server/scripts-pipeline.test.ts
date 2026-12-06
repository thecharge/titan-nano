import { expect, test } from "bun:test";
import {
  scriptExecutionGuardsJourney,
  sqlToPythonPipelineJourney,
} from "../../factories/scripts-pipeline.ts";

test("runs real SQL-to-Python CSV, PSV, and TSV pipeline with verified SHA-256 hashes and isolated env", async () => {
  expect(await sqlToPythonPipelineJourney()).toEqual({
    languages: ["python", "typescript", "javascript", "sql"],
    allAvailable: true,
    sqlStatus: "completed",
    sqlShaMatches: true,
    sqlReplaySame: true,
    pyStatus: "completed",
    pyShaMatches: true,
    csv: "name,score\nalpha,10\nbeta,20",
    psv: "name|score\nalpha|10\nbeta|20",
    tsv: "name\tscore\nalpha\t10\nbeta\t20",
    secretLeaked: false,
    tsStdout: "TITAN-V2",
    historyCount: 1,
    outsiderRun: "NOT_FOUND",
  });
});

test("enforces read-only SQL, non-zero errors, timeouts, unavailable toolchains, and kind guards", async () => {
  expect(await scriptExecutionGuardsJourney()).toEqual({
    writeStatus: "failed",
    writeStderr: "SQL script execution permits only single read-only SELECT statements.",
    badSqlStatus: "failed",
    failStatus: "failed",
    failExitCode: 2,
    failStderr: "boom",
    slowStatus: "timed_out",
    missingStatus: "unavailable",
    notScriptErr: "INVALID_INPUT",
    digestConflict: "REVISION_CONFLICT",
  });
});
