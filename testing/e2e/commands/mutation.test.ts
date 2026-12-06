import { expect, test } from "bun:test";
import {
  mutationCommand,
  mutationFailureCases,
  refusedMutationCommand,
  requiredMutationResult,
  selectedMutationCommand,
  stageMutationGuide,
} from "../../factories/mutation.ts";

let accessChecked = false;
let parallelChecked = false;
let documentationChecked = false;
let writersChecked = false;
let telemetryChecked = false;
let projectsChecked = false;
let artifactsChecked = false;
let runBoundariesChecked = false;
let runGuardsChecked = false;
let falsificationChecked = false;
let intelligenceChecked = false;
let automationsChecked = false;
let artifactsDemandsChecked = false;
let extensionsFederationChecked = false;
let scriptsChecked = false;
let componentsChecked = false;
let executorsChecked = false;
let reliabilityChecked = false;
let orgsAdaptersChecked = false;
let ergonomicsChecked = false;
let platformChecked = false;
let verificationChecked = false;
let workflowChainChecked = false;
let federationTransportChecked = false;
let refusedChecked = 0;
let checked: Awaited<ReturnType<typeof mutationCommand>> | undefined;
test.each(mutationFailureCases)(
  "refuses invalid mutation scoring: $mode",
  async (fixture) => {
    const result = await refusedMutationCommand(fixture.mode);
    expect(result.exit).toBe(1);
    expect(result.output).toContain(fixture.message);
    expect(result.report).toBe(fixture.report);
    expect(result.killed).toBe(0);
    expect(result.unchanged).toBe(true);
    refusedChecked++;
  },
  20000,
);
test("checks bounded work mutations through the public command", async () => {
  const result = await selectedMutationCommand("parallel-work");
  expect(result.actual).toEqual(result.expected);
  parallelChecked = true;
}, 180000);
test("checks writer grant mutations through the public command", async () => {
  const result = await selectedMutationCommand("item-writers");
  expect(result.actual).toEqual(result.expected);
  writersChecked = true;
}, 180000);
test("checks project space mutations through the public command", async () => {
  const result = await selectedMutationCommand("project-spaces");
  expect(result.actual).toEqual(result.expected);
  projectsChecked = true;
}, 180000);
test("checks telemetry index mutations through the public command", async () => {
  const result = await selectedMutationCommand("telemetry-index");
  expect(result.actual).toEqual(result.expected);
  telemetryChecked = true;
}, 180000);
test("checks artifact storage mutations through the public command", async () => {
  const result = await selectedMutationCommand("artifact-storage");
  expect(result.actual).toEqual(result.expected);
  artifactsChecked = true;
}, 180000);
test("checks run input and paging mutations through the public command", async () => {
  const result = await selectedMutationCommand("run-boundaries");
  expect(result.actual).toEqual(result.expected);
  runBoundariesChecked = true;
}, 180000);
test("checks durable run guard mutations through the public command", async () => {
  const result = await selectedMutationCommand("run-guards");
  expect(result.actual).toEqual(result.expected);
  runGuardsChecked = true;
}, 180000);
test("checks falsification and arbitration mutations through the public command", async () => {
  const result = await selectedMutationCommand("falsification");
  expect(result.actual).toEqual(result.expected);
  falsificationChecked = true;
}, 180000);
test("checks ingestion and calibration mutations through the public command", async () => {
  const result = await selectedMutationCommand("intelligence");
  expect(result.actual).toEqual(result.expected);
  intelligenceChecked = true;
}, 180000);
test("checks native automation and schedule mutations through the public command", async () => {
  const result = await selectedMutationCommand("automations");
  expect(result.actual).toEqual(result.expected);
  automationsChecked = true;
}, 180000);
test("checks artifact transfer, S3, and demand packet mutations through the public command", async () => {
  const result = await selectedMutationCommand("artifacts-demands");
  expect(result.actual).toEqual(result.expected);
  artifactsDemandsChecked = true;
}, 180000);
test("checks extension sandbox and federation quorum mutations through the public command", async () => {
  const result = await selectedMutationCommand("extensions-federation");
  expect(result.actual).toEqual(result.expected);
  extensionsFederationChecked = true;
}, 180000);
test("checks script execution and read-only SQL mutations through the public command", async () => {
  const result = await selectedMutationCommand("scripts");
  expect(result.actual).toEqual(result.expected);
  scriptsChecked = true;
}, 180000);
test("checks component routing, circuit breaker, and legacy import mutations through the public command", async () => {
  const result = await selectedMutationCommand("components");
  expect(result.actual).toEqual(result.expected);
  componentsChecked = true;
}, 180000);
test("checks executor file-claim, lease fencing, dependency invalidation, and budget mutations through the public command", async () => {
  const result = await selectedMutationCommand("executors");
  expect(result.actual).toEqual(result.expected);
  executorsChecked = true;
}, 180000);
test("checks formal solver, dead-letter replay grants, and cause-chain loop mutations through the public command", async () => {
  const result = await selectedMutationCommand("reliability");
  expect(result.actual).toEqual(result.expected);
  reliabilityChecked = true;
}, 180000);
test("checks organization catalog, last-owner, legal-hold, and provider adapter mutations through the public command", async () => {
  const result = await selectedMutationCommand("orgs-adapters");
  expect(result.actual).toEqual(result.expected);
  orgsAdaptersChecked = true;
}, 180000);
test("checks capability schema introspection mutations through the public command", async () => {
  const result = await selectedMutationCommand("ergonomics");
  expect(result.actual).toEqual(result.expected);
  ergonomicsChecked = true;
}, 180000);
test("checks async operation terminal guards and starter manifest preservation mutations through the public command", async () => {
  const result = await selectedMutationCommand("platform");
  expect(result.actual).toEqual(result.expected);
  platformChecked = true;
}, 180000);
test("checks verification proof gates, skill guide digests, and telemetry baggage sanitization mutations through the public command", async () => {
  const result = await selectedMutationCommand("verification");
  expect(result.actual).toEqual(result.expected);
  verificationChecked = true;
}, 180000);
test("checks composable workflow chain, input mapping, and external MCP JSON-RPC mutations through the public command", async () => {
  const result = await selectedMutationCommand("workflow-chain");
  expect(result.actual).toEqual(result.expected);
  workflowChainChecked = true;
}, 180000);
test("checks live Titan-to-Titan federation transport privacy and revocation mutations through the public command", async () => {
  const result = await selectedMutationCommand("federation-transport");
  expect(result.actual).toEqual(result.expected);
  federationTransportChecked = true;
}, 180000);
test("checks documentation package mutations through the public command", async () => {
  const result = await selectedMutationCommand("documentation-package");
  expect(result.actual).toEqual(result.expected);
  documentationChecked = true;
}, 180000);
test("checks request access mutations through the public command", async () => {
  const result = await selectedMutationCommand("request-access");
  expect(result.actual).toEqual(result.expected);
  accessChecked = true;
}, 180000);

test("runs dashboard mutations through the public command and generates its guide", async () => {
  expect(accessChecked).toBe(true);
  expect(parallelChecked).toBe(true);
  expect(documentationChecked).toBe(true);
  expect(writersChecked).toBe(true);
  expect(telemetryChecked).toBe(true);
  expect(projectsChecked).toBe(true);
  expect(artifactsChecked).toBe(true);
  expect(runBoundariesChecked).toBe(true);
  expect(runGuardsChecked).toBe(true);
  expect(falsificationChecked).toBe(true);
  expect(intelligenceChecked).toBe(true);
  expect(automationsChecked).toBe(true);
  expect(artifactsDemandsChecked).toBe(true);
  expect(extensionsFederationChecked).toBe(true);
  expect(scriptsChecked).toBe(true);
  expect(componentsChecked).toBe(true);
  expect(executorsChecked).toBe(true);
  expect(reliabilityChecked).toBe(true);
  expect(orgsAdaptersChecked).toBe(true);
  expect(ergonomicsChecked).toBe(true);
  expect(platformChecked).toBe(true);
  expect(verificationChecked).toBe(true);
  expect(workflowChainChecked).toBe(true);
  expect(federationTransportChecked).toBe(true);
  expect(refusedChecked).toBe(mutationFailureCases.length);
  const result = await mutationCommand();
  checked = result;
  expect(result.all.actual).toEqual(result.all.expected);
  expect(result.report.baseline).toBe("pass");
  expect(result.report.sourceHash).toBe(result.hash);
  expect(result.report.mutants).toEqual(result.expected);
  expect(result.runs.baseline).toBe("pass");
  expect(result.runs.sourceHash).toBe(result.runHash);
  expect(result.runs.mutants).toEqual(result.runExpected);
  expect(result.streams.baseline).toBe("pass");
  expect(result.streams.sourceHash).toBe(result.streamHash);
  expect(result.streams.mutants).toEqual(result.streamExpected);
  expect(result.templates.baseline).toBe("pass");
  expect(result.templates.sourceHash).toBe(result.templateHash);
  expect(result.templates.mutants).toEqual(result.templateExpected);
  expect(result.migrations.baseline).toBe("pass");
  expect(result.migrations.sourceHash).toBe(result.migrationHash);
  expect(result.migrations.mutants).toEqual(result.migrationExpected);
  expect(result.closedStreams.baseline).toBe("pass");
  expect(result.closedStreams.sourceHash).toBe(result.closedStreamHash);
  expect(result.closedStreams.mutants).toEqual(result.closedStreamExpected);
  expect(result.pipeline.baseline).toBe("pass");
  expect(result.pipeline.sourceHash).toBe(result.pipelineHash);
  expect(result.pipeline.mutants).toEqual(result.pipelineExpected);
}, 300000);

test("checks the remaining mutation reports before generating the guide", async () => {
  const result = requiredMutationResult(checked);
  expect(result.streamAccess.baseline).toBe("pass");
  expect(result.streamAccess.sourceHash).toBe(result.streamAccessHash);
  expect(result.streamAccess.mutants).toEqual(result.streamAccessExpected);
  expect(result.admissionDispatch.baseline).toBe("pass");
  expect(result.admissionDispatch.sourceHash).toBe(result.admissionDispatchHash);
  expect(result.admissionDispatch.mutants).toEqual(result.admissionDispatchExpected);
  expect(result.admissionStore.baseline).toBe("pass");
  expect(result.admissionStore.sourceHash).toBe(result.admissionStoreHash);
  expect(result.admissionStore.mutants).toEqual(result.admissionStoreExpected);
  expect(result.discoveryAccess.baseline).toBe("pass");
  expect(result.discoveryAccess.sourceHash).toBe(result.discoveryAccessHash);
  expect(result.discoveryAccess.mutants).toEqual(result.discoveryAccessExpected);
  expect(result.people.baseline).toBe("pass");
  expect(result.people.sourceHash).toBe(result.peopleHash);
  expect(result.people.mutants).toEqual(result.peopleExpected);
  expect(result.accountTokens.baseline).toBe("pass");
  expect(result.accountTokens.sourceHash).toBe(result.accountTokenHash);
  expect(result.accountTokens.mutants).toEqual(result.accountTokenExpected);
  expect(result.ownerAccess.baseline).toBe("pass");
  expect(result.ownerAccess.sourceHash).toBe(result.ownerAccessHash);
  expect(result.ownerAccess.mutants).toEqual(result.ownerAccessExpected);
  await stageMutationGuide(result.hash);
}, 180000);
