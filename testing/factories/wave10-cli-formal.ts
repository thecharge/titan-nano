import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkOpenCodeVersion } from "@titan/config";
import { CatalogKind, LocaleKey, OperationName } from "@titan/constants";
import { formatLocaleMessage } from "@titan/messages";
import { CatalogResultSchema } from "@titan/types";
import { workspaceRoot } from "./commands.ts";
import { parentCommand } from "./local-command.ts";
import { findDafnyBinary, runDafnyVerify } from "./wave9-formal.ts";
import { usingDelivery } from "./workspace-delivery.ts";

export async function wave10CliLocaleAndOpenCodeVersionJourney() {
  return usingDelivery(async (fixture) => {
    const origin = fixture.server.url.origin;
    const createPayload = JSON.stringify({
      requestKey: crypto.randomUUID(),
      content: {
        kind: CatalogKind.skill,
        title: "CLI Round Trip Skill",
        instructions: "Created from CLI and read via HTTP and MCP.",
        dependencies: [],
      },
    });
    const cliCreate = await parentCommand([
      "apps/server/src/main.ts",
      "call",
      origin,
      OperationName.create,
      createPayload,
    ]);
    const created = CatalogResultSchema.parse(JSON.parse(cliCreate.stdout)).result;
    const cliList = await parentCommand([
      "apps/server/src/main.ts",
      "call",
      origin,
      OperationName.list,
    ]);
    const cliBadArgs = await parentCommand(["apps/server/src/main.ts", "call", origin]);
    const cliUnknownOp = await parentCommand([
      "apps/server/src/main.ts",
      "call",
      origin,
      "unknown.operation",
    ]);

    const httpRes = await fetch(new URL(`/api/v1/${OperationName.get}`, origin), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: created.id }),
    });
    const httpItem = CatalogResultSchema.parse(await httpRes.json()).result;
    const mcpReply = await fixture.client.callTool({
      name: "catalog_get",
      arguments: { id: created.id },
    });
    const mcpItem = CatalogResultSchema.parse(mcpReply.structuredContent).result;

    const localeSummary = verifyLocaleAndOpenCodeChecks();
    return {
      cliCreateCode: cliCreate.code,
      cliListCode: cliList.code,
      cliListIncludesCreated: cliList.stdout.includes(created.id),
      cliBadArgsCode: cliBadArgs.code,
      cliUnknownOpCode: cliUnknownOp.code,
      cliHttpMcpAgree:
        httpItem.id === created.id &&
        mcpItem.id === created.id &&
        mcpItem.content.title === "CLI Round Trip Skill",
      ...localeSummary,
    };
  });
}

function verifyLocaleAndOpenCodeChecks() {
  const enTitle = formatLocaleMessage("en", LocaleKey.dashboardTitle);
  const deReady = formatLocaleMessage("de", LocaleKey.workReady);
  const arDenied = formatLocaleMessage("ar", LocaleKey.accessDenied);
  const frFallback = formatLocaleMessage("fr", LocaleKey.proofRequired, true);
  let unknownLocaleRejected = false;
  try {
    formatLocaleMessage("xx-unknown", LocaleKey.dashboardTitle, false);
  } catch {
    unknownLocaleRejected = true;
  }
  let missingKeyRejected = false;
  try {
    formatLocaleMessage("en", "missing.key", false);
  } catch {
    missingKeyRejected = true;
  }
  const checkedOpenCode = checkOpenCodeVersion("1.2.3");
  let uncheckedMajorRejected = false;
  try {
    checkOpenCodeVersion("9.0.0");
  } catch {
    uncheckedMajorRejected = true;
  }
  let invalidVersionRejected = false;
  try {
    checkOpenCodeVersion("canary-untrusted");
  } catch {
    invalidVersionRejected = true;
  }
  return {
    enLtr: enTitle.direction === "ltr" && !enTitle.fallbackUsed,
    deExpanded: deReady.text.length > enTitle.text.length && deReady.direction === "ltr",
    arRtl: arDenied.direction === "rtl" && arDenied.locale === "ar",
    frFallbackToEn: frFallback.fallbackUsed && frFallback.locale === "en",
    unknownLocaleRejected,
    missingKeyRejected,
    openCodeVersionChecked: checkedOpenCode.checked && checkedOpenCode.major === 1,
    uncheckedMajorRejected,
    invalidVersionRejected,
  };
}

export async function wave10FederationFormalModelJourney() {
  const federationPath = join(workspaceRoot, "formal/federation.dfy");
  const source = await readFile(federationPath, "utf8");
  const hash = createHash("sha256").update(source).digest("hex");
  const binary = await findDafnyBinary();
  let verifiedFederation = false;
  let brokenTermRejected = false;
  let brokenQuorumRejected = false;
  if (binary) {
    const res = await runDafnyVerify(binary, federationPath);
    verifiedFederation = res.exitCode === 0 && res.output.includes("0 errors");
    const scratch = await mkdtemp(join(tmpdir(), "titan-fed-broken-"));
    try {
      const brokenTermFile = join(scratch, "broken-term.dfy");
      await writeFile(
        brokenTermFile,
        source.replace("requestTerm >= currentTerm && linkActive\n  }", "linkActive\n  }"),
      );
      brokenTermRejected = (await runDafnyVerify(binary, brokenTermFile)).exitCode !== 0;

      const brokenQuorumFile = join(scratch, "broken-quorum.dfy");
      await writeFile(
        brokenQuorumFile,
        source.replace(
          "totalNodes > 0 && acknowledgements * 2 > totalNodes && linkActive\n  }",
          "totalNodes > 0 && linkActive\n  }",
        ),
      );
      brokenQuorumRejected = (await runDafnyVerify(binary, brokenQuorumFile)).exitCode !== 0;
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  }
  return {
    hasDafnyBinary: binary !== null,
    hashLength: hash.length,
    verifiedFederation,
    brokenTermRejected,
    brokenQuorumRejected,
  };
}
