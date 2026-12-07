import { join, resolve } from "node:path";
import { HookFile, LicensePolicy } from "@titan/constants";
import { LicenseMessages, licenseKey } from "@titan/messages";
import { atomicWrite, readFileBytes } from "@titan/streams";
import {
  dependencyLicenses,
  dependencyNotices,
  licenseProblems,
  readLicenseExceptions,
  readLicenseReviews,
} from "./licenses.ts";

const root = resolve(import.meta.dir, HookFile.RepositoryRoot);
async function check(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === LicensePolicy.help) {
    console.log(LicenseMessages.usage);
    return;
  }
  if (args.length > 1 || (args[0] !== undefined && args[0] !== LicensePolicy.write))
    throw new Error(LicenseMessages.arguments);

  const output = await dependencyNotices(root);
  const file = join(root, LicensePolicy.notices);
  if (args[0] === LicensePolicy.write) await atomicWrite(file, output);
  else if (!(await readFileBytes(file, LicensePolicy.totalBytes)).equals(output))
    throw new Error(LicenseMessages.stale);
  const product = new Set(
    (await dependencyLicenses(root)).map((entry) => licenseKey(entry.name, entry.version)),
  );
  const problems = licenseProblems(
    await dependencyLicenses(root, true),
    await readLicenseReviews(root),
    await readLicenseExceptions(root),
    product,
  );
  for (const problem of problems) console.error(problem);
  if (problems.length) process.exitCode = 1;
  else console.log(LicenseMessages.checked);
}

try {
  await check();
} catch (error) {
  console.error(error instanceof Error ? error.message : LicenseMessages.missing);
  process.exitCode = 1;
}
