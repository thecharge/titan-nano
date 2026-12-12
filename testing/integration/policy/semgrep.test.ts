import { beforeAll, expect, test } from "bun:test";
import {
  scanSemgrepFixtures,
  semgrepAcceptedCases,
  semgrepRejectedCases,
} from "../../factories/semgrep-cases.ts";

const patience = 60000;
const root = new URL("../../../", import.meta.url).pathname;

let findings: boolean[];

beforeAll(async () => {
  findings = await scanSemgrepFixtures(root);
}, patience);

test.each(semgrepRejectedCases)("Semgrep rejects %s", (_name, index) => {
  expect(findings[index]).toBe(true);
});

test.each(semgrepAcceptedCases)("Semgrep accepts %s", (_source, index) => {
  expect(findings[index]).toBe(false);
});
