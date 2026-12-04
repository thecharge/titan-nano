import { ReleaseSettings } from "@titan/constants";
import { z } from "zod";

const manifest = ReleaseSettings.manifestContent;
export const ReleaseManifestSchema = z.strictObject({
  name: z.literal(manifest.name),
  version: z.literal(manifest.version),
  private: z.literal(true),
  type: z.literal(manifest.type),
  license: z.literal(manifest.license),
  engines: z.strictObject({ bun: z.literal(manifest.engines.bun) }),
  exports: z.literal(manifest.exports),
  files: z.tuple([
    z.literal(manifest.files[0]),
    z.literal(manifest.files[1]),
    z.literal(manifest.files[2]),
    z.literal(manifest.files[3]),
    z.literal(manifest.files[4]),
  ]),
});
