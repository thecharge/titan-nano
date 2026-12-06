import { ArtifactMountSettings, ArtifactStorageSettings } from "@titan/constants";
import { z } from "zod";

export const ArtifactObjectKeySchema = z.uuid();
export const ArtifactObjectFlagsSchema = z.strictObject({
  nonBlock: z.int().positive(),
  noFollow: z.int().positive(),
});

export const ArtifactDirectoryFlagsSchema = z.strictObject({
  directory: z.int().positive(),
  noFollow: z.int().positive(),
});

export const ArtifactLocalRootSchema = z
  .string()
  .max(ArtifactStorageSettings.maximumRootLength)
  .regex(ArtifactStorageSettings.rootPattern)
  .refine((path) => {
    const parts = path.split(ArtifactStorageSettings.directoryRoot).slice(1);
    return (
      parts.length <= ArtifactStorageSettings.maximumRootParts &&
      parts.every(
        (part) =>
          part !== ArtifactStorageSettings.parentPart &&
          part !== ArtifactStorageSettings.currentPart,
      )
    );
  });

export const ArtifactBytePlanSchema = z.strictObject({
  bytes: z.int().nonnegative().max(ArtifactStorageSettings.maximumBytes),
  checksum: z.string().regex(ArtifactStorageSettings.checksumPattern),
  chunkBytes: z
    .int()
    .positive()
    .max(ArtifactStorageSettings.maximumChunkBytes)
    .default(ArtifactStorageSettings.chunkBytes),
  timeoutMs: z
    .int()
    .positive()
    .max(ArtifactStorageSettings.maximumTimeoutMs)
    .default(ArtifactStorageSettings.timeoutMs),
});
export type ArtifactBytePlan = z.infer<typeof ArtifactBytePlanSchema>;
export const ArtifactByteReceiptSchema = z.strictObject({
  bytes: z.int().nonnegative().max(ArtifactStorageSettings.maximumBytes),
  checksum: z.string().regex(ArtifactStorageSettings.checksumPattern),
});
export type ArtifactByteReceipt = z.infer<typeof ArtifactByteReceiptSchema>;
export const ArtifactByteProgressSchema = z.strictObject({
  bytes: z.int().nonnegative(),
  emptyChunks: z.int().nonnegative(),
  deadline: z.number().finite().positive(),
});
export type ArtifactByteProgress = z.infer<typeof ArtifactByteProgressSchema>;

export const ArtifactByteSinkSchema = z.object({
  write: z.function({
    input: [
      z.instanceof(Uint8Array),
      z.int().nonnegative(),
      z.int().nonnegative(),
      z.int().nonnegative(),
    ],
    output: z.promise(z.object({ bytesWritten: z.int().nonnegative() })),
  }),
  sync: z.function({ input: [], output: z.promise(z.void()) }),
  stat: z.function({
    input: [],
    output: z.promise(
      z.object({
        size: z.number().nonnegative(),
        isFile: z.function({ input: [], output: z.boolean() }),
      }),
    ),
  }),
});
export type ArtifactByteSink = z.infer<typeof ArtifactByteSinkSchema>;

export const ArtifactByteSourceSchema = ArtifactByteSinkSchema.pick({ stat: true }).extend({
  read: z.function({
    input: [
      z.instanceof(Uint8Array),
      z.int().nonnegative(),
      z.int().positive(),
      z.int().nonnegative(),
    ],
    output: z.promise(z.object({ bytesRead: z.int().nonnegative() })),
  }),
});
export type ArtifactByteSource = z.infer<typeof ArtifactByteSourceSchema>;

export const ArtifactDirectoryIdentitySchema = z.strictObject({
  device: z
    .string()
    .max(ArtifactStorageSettings.identityPartLength)
    .regex(ArtifactStorageSettings.identityPartPattern),
  inode: z
    .string()
    .max(ArtifactStorageSettings.identityPartLength)
    .regex(ArtifactStorageSettings.identityPartPattern),
});
export type ArtifactDirectoryIdentity = z.infer<typeof ArtifactDirectoryIdentitySchema>;

export const ArtifactMountPathSchema = z.union([
  z.literal(ArtifactStorageSettings.directoryRoot),
  ArtifactLocalRootSchema,
]);
export const ArtifactMountEntrySchema = z.strictObject({
  id: z.string().regex(ArtifactMountSettings.integer),
  device: z.string().regex(ArtifactMountSettings.device),
  root: z.string().min(1).max(ArtifactStorageSettings.maximumRootLength),
  point: ArtifactMountPathSchema,
});
export type ArtifactMountEntry = z.infer<typeof ArtifactMountEntrySchema>;
export const ArtifactMountPositionSchema = ArtifactMountEntrySchema.pick({ device: true }).extend({
  location: ArtifactMountPathSchema,
});
export type ArtifactMountPosition = z.infer<typeof ArtifactMountPositionSchema>;
