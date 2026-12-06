import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  CatalogKind,
  OperationName,
  VerificationOperations,
  VerificationProperty,
  VerificationStatus,
} from "@titan/constants";
import { workspaceRoot } from "./commands.ts";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

export async function findDafnyBinary(): Promise<string | null> {
  const configured = process.env.TITAN_PROOF_TOOLCHAIN;
  if (configured) {
    const candidate = configured.endsWith("/dafny") ? configured : join(configured, "dafny");
    if (await Bun.file(candidate).exists()) return candidate;
  }
  const sibling = resolve(
    workspaceRoot,
    "../titan-nano-v2-delivery/.titan-delivery/dafny-4.11.0/dafny/dafny",
  );
  if (await Bun.file(sibling).exists()) return sibling;
  return Bun.which("dafny");
}

export async function runDafnyVerify(binary: string, file: string) {
  const child = Bun.spawn([binary, "verify", file], {
    stdout: "pipe",
    stderr: "pipe",
    timeout: 60000,
  });
  const stdout = await new Response(child.stdout).text();
  const stderr = await new Response(child.stderr).text();
  const exitCode = await child.exited;
  return { exitCode, output: stdout + stderr };
}

export async function wave9FormalModelsAndCounterexamplesJourney() {
  const coordinationPath = join(workspaceRoot, "formal/coordination.dfy");
  const automationsPath = join(workspaceRoot, "formal/automations.dfy");
  const coordinationSource = await readFile(coordinationPath, "utf8");
  const automationsSource = await readFile(automationsPath, "utf8");
  const coordinationHash = createHash("sha256").update(coordinationSource).digest("hex");
  const automationsHash = createHash("sha256").update(automationsSource).digest("hex");
  const binary = await findDafnyBinary();
  let verifiedCoordination = false;
  let verifiedAutomations = false;
  let brokenFenceRejected = false;
  let brokenDuplicateRejected = false;
  let brokenBackupRejected = false;

  if (binary) {
    const coordRes = await runDafnyVerify(binary, coordinationPath);
    const autoRes = await runDafnyVerify(binary, automationsPath);
    verifiedCoordination = coordRes.exitCode === 0 && coordRes.output.includes("0 errors");
    verifiedAutomations = autoRes.exitCode === 0 && autoRes.output.includes("0 errors");
    const scratch = await mkdtemp(join(tmpdir(), "titan-formal-broken-"));
    try {
      const brokenFenceFile = join(scratch, "broken-fence.dfy");
      await writeFile(
        brokenFenceFile,
        coordinationSource.replace("&& !cancelled && !revoked", "&& !cancelled"),
      );
      brokenFenceRejected = (await runDafnyVerify(binary, brokenFenceFile)).exitCode !== 0;

      const brokenDupFile = join(scratch, "broken-dup.dfy");
      await writeFile(
        brokenDupFile,
        automationsSource.replace(
          "automationEnabled && scheduleEnabled && ownerGenerationMatches && !occurrenceAlreadyRecorded",
          "automationEnabled && scheduleEnabled && ownerGenerationMatches",
        ),
      );
      brokenDuplicateRejected = (await runDafnyVerify(binary, brokenDupFile)).exitCode !== 0;

      const brokenBackupFile = join(scratch, "broken-backup.dfy");
      await writeFile(
        brokenBackupFile,
        coordinationSource.replace(
          "backupVerified && !requestsHostSocket && !hasArbitraryCommand",
          "!requestsHostSocket && !hasArbitraryCommand",
        ),
      );
      brokenBackupRejected = (await runDafnyVerify(binary, brokenBackupFile)).exitCode !== 0;
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  }

  const binding = await verifyFormalProofReleaseBinding(coordinationHash);
  return {
    hasDafnyBinary: binary !== null,
    coordinationHashLength: coordinationHash.length,
    automationsHashLength: automationsHash.length,
    verifiedCoordination,
    verifiedAutomations,
    brokenFenceRejected,
    brokenDuplicateRejected,
    brokenBackupRejected,
    ...binding,
  };
}

async function verifyFormalProofReleaseBinding(proofHash: string) {
  return usingDelivery(async (fixture) => {
    const skill = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.skill,
          title: "Formally Checked Skill",
          instructions: "Run with verified formal coordination guard.",
          dependencies: [],
        },
      })
    ).result;
    const workflow = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.workflow,
          title: "Formally Checked Workflow",
          steps: [
            {
              key: "verified_step",
              skill: { id: skill.id, revision: skill.revision },
              persona: null,
              after: [],
            },
          ],
        },
      })
    ).result;
    await fixture.sdk.call(VerificationOperations.verify, {
      requestKey: crypto.randomUUID(),
      itemId: workflow.id,
      revision: workflow.revision,
      property: VerificationProperty.formalGuardProved,
      status: VerificationStatus.passed,
      evidenceSummary: `Dafny 4.11.0 coordination verified sha256:${proofHash}`,
      proofSource: "formal/coordination.dfy",
    });
    const published = (
      await fixture.sdk.call(VerificationOperations.publish, {
        requestKey: crypto.randomUUID(),
        itemId: workflow.id,
        expectedRevision: workflow.revision,
        requiredProperties: [VerificationProperty.formalGuardProved],
      })
    ).result;
    const edited = (
      await fixture.sdk.call(OperationName.update, {
        requestKey: crypto.randomUUID(),
        id: workflow.id,
        expectedRevision: workflow.revision,
        content: {
          kind: CatalogKind.workflow,
          title: "Edited Unverified Workflow",
          steps: [
            {
              key: "verified_step",
              skill: { id: skill.id, revision: skill.revision },
              persona: null,
              after: [],
            },
          ],
        },
      })
    ).result;
    const stalePublishCode = await codeOf(
      fixture.sdk.call(VerificationOperations.publish, {
        requestKey: crypto.randomUUID(),
        itemId: workflow.id,
        expectedRevision: edited.revision,
        requiredProperties: [VerificationProperty.formalGuardProved],
      }),
    );
    return {
      publishedRevision: published.revision,
      stalePublishCode,
    };
  });
}
