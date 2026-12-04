import { copyFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { LicensePolicy, SdkBuild } from "@titan/constants";
import { build } from "tsdown";

export async function buildSdk(): Promise<void> {
  await build({
    config: false,
    entry: [SdkBuild.entry],
    outDir: SdkBuild.output,
    tsconfig: SdkBuild.tsconfig,
    format: [...SdkBuild.formats],
    deps: { neverBundle: [...SdkBuild.externals] },
    dts: { eager: true },
    clean: true,
    fixedExtension: false,
    logLevel: SdkBuild.logLevel,
  });
  await writeFile(SdkBuild.manifest, JSON.stringify(SdkBuild.manifestContent));
  await copyFile(SdkBuild.licenseSource, SdkBuild.licenseOutput);
  await copyFile(SdkBuild.readmeSource, SdkBuild.readmeOutput);
  for (const name of [LicensePolicy.notice, LicensePolicy.notices])
    await copyFile(name, join(SdkBuild.output, name));
}

if (import.meta.main) await buildSdk();
