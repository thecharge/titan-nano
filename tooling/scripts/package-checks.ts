import { DeliverySettings } from "@titan/constants";
import { type DeliveryCheckName, DeliveryCheckSchema, type HookRunner } from "@titan/types";
import { commandStatus } from "./hook-process.ts";
import { selectOfflineTests } from "./offline-selection.ts";

export async function checkInstalledPackages(
  root: string,
  name: DeliveryCheckName,
  run: HookRunner = commandStatus,
): Promise<number> {
  const selected = DeliveryCheckSchema.parse(name);
  const files = await selectOfflineTests(root, DeliverySettings.checkFiles[selected]);
  const installed = await run([process.execPath, DeliverySettings.test, ...files], root);
  const release = await run([process.execPath, ...DeliverySettings.release], root);
  return installed || release;
}
