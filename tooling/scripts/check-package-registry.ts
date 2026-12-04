import { resolve } from "node:path";
import { DeliveryCheck, HookFile } from "@titan/constants";
import { checkInstalledPackages } from "./package-checks.ts";

process.exitCode = await checkInstalledPackages(
  resolve(import.meta.dir, HookFile.RepositoryRoot),
  DeliveryCheck.registry,
);
