import { expect, test } from "bun:test";
import { runSemgrep } from "../../../tooling/scripts/check-sast.ts";
import { semgrepFixture, semgrepInsecure, semgrepSafe } from "../../factories/semgrep-cases.ts";

const patience = 60000;
const root = new URL("../../../", import.meta.url).pathname;

test.each(semgrepInsecure)(
  "Semgrep rejects %s",
  async (_name, source) => {
    expect(await runSemgrep(root, [await semgrepFixture(source)])).not.toBe(0);
  },
  patience,
);

test.each(semgrepSafe)(
  "Semgrep accepts %s",
  async (source) => {
    expect(await runSemgrep(root, [await semgrepFixture(source)])).toBe(0);
  },
  patience,
);
