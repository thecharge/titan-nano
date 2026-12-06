import { expect, test } from "bun:test";
import {
  wave10CliLocaleAndOpenCodeVersionJourney,
  wave10FederationFormalModelJourney,
} from "../../factories/wave10-cli-formal.ts";

test("completes CLI-HTTP-MCP catalog round trip, enforces strict locale catalogs with RTL, and validates checked OpenCode versions", async () => {
  const result = await wave10CliLocaleAndOpenCodeVersionJourney();
  expect(result.cliCreateCode).toBe(0);
  expect(result.cliListCode).toBe(0);
  expect(result.cliListIncludesCreated).toBe(true);
  expect(result.cliBadArgsCode).toBe(1);
  expect(result.cliUnknownOpCode).toBe(1);
  expect(result.cliHttpMcpAgree).toBe(true);
  expect(result.enLtr).toBe(true);
  expect(result.deExpanded).toBe(true);
  expect(result.arRtl).toBe(true);
  expect(result.frFallbackToEn).toBe(true);
  expect(result.unknownLocaleRejected).toBe(true);
  expect(result.missingKeyRejected).toBe(true);
  expect(result.openCodeVersionChecked).toBe(true);
  expect(result.uncheckedMajorRejected).toBe(true);
  expect(result.invalidVersionRejected).toBe(true);
}, 30000);

test("verifies federation hierarchy, term fencing, quorum, and retraction Dafny model plus broken counterexamples", async () => {
  const result = await wave10FederationFormalModelJourney();
  expect(result.hasDafnyBinary).toBe(true);
  expect(result.hashLength).toBe(64);
  expect(result.verifiedFederation).toBe(true);
  expect(result.brokenTermRejected).toBe(true);
  expect(result.brokenQuorumRejected).toBe(true);
}, 120000);
