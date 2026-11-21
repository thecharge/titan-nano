import {
  HarnessCommands,
  KnowledgeMeaningLocal,
  KnowledgeMemoryDatabase,
  MinimumBunVersion,
  OptionalPrerequisites,
  PrerequisiteName,
  RequiredPrerequisites,
  ScriptSandbox,
} from "@titan/constants";
import { openVectorIndex } from "@titan/knowledge";
import {
  harnessRepair,
  KnowledgeMessage,
  prerequisiteRepair,
  sqliteVectorRepair,
} from "@titan/messages";
import type { CliServices, PrerequisiteStatus } from "@titan/types";
import { compareRelease, releaseVersion } from "./updates.ts";

function supportedBun(version: string): boolean {
  const installed = releaseVersion(version);
  const minimum = releaseVersion(MinimumBunVersion);
  return installed !== null && minimum !== null && compareRelease(installed, minimum) >= 0;
}

function status(
  name: string,
  required: boolean,
  ready: boolean,
  repair: string,
): PrerequisiteStatus {
  return { name, required, ready, repair: ready ? null : repair };
}

export function checkPrerequisites(
  services: CliServices,
  harness: string | null,
): PrerequisiteStatus[] {
  const tools = [...RequiredPrerequisites, ...OptionalPrerequisites].map((name) => {
    const required = RequiredPrerequisites.some((item) => item === name);
    const ready =
      name === PrerequisiteName.Bun
        ? supportedBun(services.runtimeVersion)
        : services.program(name) !== null;
    return status(name, required, ready, prerequisiteRepair[name]);
  });
  const agent = HarnessCommands.filter((entry) => String(entry.harness) === harness).map((entry) =>
    status(
      entry.command,
      false,
      services.program(entry.command) !== null,
      harnessRepair(entry.command),
    ),
  );
  return [...tools, ...agent];
}

export async function checkSqliteVector(
  load = openVectorIndex,
  platform: NodeJS.Platform = process.platform,
): Promise<PrerequisiteStatus> {
  const portable = platform === ScriptSandbox.Mac;
  const name = portable ? KnowledgeMeaningLocal.Portable : KnowledgeMeaningLocal.SqliteVec;
  try {
    const index = await load(KnowledgeMemoryDatabase, platform);
    await index.close();
    return { name, required: false, ready: true, repair: null };
  } catch {
    if (portable) return status(name, false, false, KnowledgeMessage.PortableVectorRepair);
    return status(name, false, false, sqliteVectorRepair(platform, process.arch));
  }
}
