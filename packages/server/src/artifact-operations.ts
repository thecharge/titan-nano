import { type Catalog, CatalogError } from "@titan/catalog";
import { ArtifactOperations, ArtifactTransferOperations, ErrorCode } from "@titan/constants";
import { ArtifactOperationMessages, ArtifactTransferMessages } from "@titan/messages";
import {
  ArtifactStorageError,
  checkArtifactRootRegistration,
  checkS3Profile,
  createArtifactObject,
  openArtifactDirectory,
  readArtifactRange,
} from "@titan/storage";
import {
  ArtifactOperationSchemas,
  type ArtifactRangeRead,
  ArtifactTransferOperationSchemas,
  type Identity,
  type OperationHandler,
  S3CheckInputSchema,
} from "@titan/types";

export function artifactOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: ArtifactOperations.registerRoot,
      description: ArtifactOperationMessages.registerRoot,
      ...ArtifactOperationSchemas[ArtifactOperations.registerRoot],
      execute: (identity, input) => registerLocalRoot(catalog, identity, input),
    },
    {
      name: ArtifactOperations.root,
      description: ArtifactOperationMessages.root,
      ...ArtifactOperationSchemas[ArtifactOperations.root],
      execute: (identity, input) => catalog.artifacts.root(identity, input),
    },
    {
      name: ArtifactOperations.roots,
      description: ArtifactOperationMessages.roots,
      ...ArtifactOperationSchemas[ArtifactOperations.roots],
      execute: (identity, input) => catalog.artifacts.roots(identity, input),
    },
    {
      name: ArtifactOperations.read,
      description: ArtifactOperationMessages.read,
      ...ArtifactOperationSchemas[ArtifactOperations.read],
      execute: (identity, input) => catalog.artifacts.read(identity, input),
    },
    {
      name: ArtifactOperations.list,
      description: ArtifactOperationMessages.list,
      ...ArtifactOperationSchemas[ArtifactOperations.list],
      execute: (identity, input) => catalog.artifacts.list(identity, input),
    },
    {
      name: ArtifactOperations.revision,
      description: ArtifactOperationMessages.revision,
      ...ArtifactOperationSchemas[ArtifactOperations.revision],
      execute: (identity, input) => catalog.artifacts.revision(identity, input),
    },
    ...artifactTransferOperations(catalog),
  ];
}

function artifactTransferOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: ArtifactTransferOperations.uploadStart,
      description: ArtifactTransferMessages.uploadStart,
      ...ArtifactTransferOperationSchemas[ArtifactTransferOperations.uploadStart],
      execute: (identity, input) => catalog.artifactTransfers.uploadStart(identity, input),
    },
    {
      name: ArtifactTransferOperations.uploadComplete,
      description: ArtifactTransferMessages.uploadComplete,
      ...ArtifactTransferOperationSchemas[ArtifactTransferOperations.uploadComplete],
      execute: (identity, input) =>
        mapStorage(() =>
          catalog.artifactTransfers.uploadComplete(identity, input, writeLocalBytes),
        ),
    },
    {
      name: ArtifactTransferOperations.uploadCancel,
      description: ArtifactTransferMessages.uploadCancel,
      ...ArtifactTransferOperationSchemas[ArtifactTransferOperations.uploadCancel],
      execute: (identity, input) => catalog.artifactTransfers.uploadCancel(identity, input),
    },
    {
      name: ArtifactTransferOperations.downloadRange,
      description: ArtifactTransferMessages.downloadRange,
      ...ArtifactTransferOperationSchemas[ArtifactTransferOperations.downloadRange],
      execute: (identity, input) =>
        mapStorage(() => catalog.artifactTransfers.downloadRange(identity, input, readLocalRange)),
    },
    {
      name: ArtifactTransferOperations.updateMetadata,
      description: ArtifactTransferMessages.updateMetadata,
      ...ArtifactTransferOperationSchemas[ArtifactTransferOperations.updateMetadata],
      execute: (identity, input) => catalog.artifactTransfers.updateMetadata(identity, input),
    },
    {
      name: ArtifactTransferOperations.remove,
      description: ArtifactTransferMessages.remove,
      ...ArtifactTransferOperationSchemas[ArtifactTransferOperations.remove],
      execute: (identity, input) => catalog.artifactTransfers.remove(identity, input),
    },
    {
      name: ArtifactTransferOperations.recover,
      description: ArtifactTransferMessages.recover,
      ...ArtifactTransferOperationSchemas[ArtifactTransferOperations.recover],
      execute: (identity, input) =>
        mapStorage(() => catalog.artifactTransfers.recover(identity, input, readLocalRange)),
    },
    {
      name: ArtifactTransferOperations.s3Check,
      description: ArtifactTransferMessages.s3Check,
      ...ArtifactTransferOperationSchemas[ArtifactTransferOperations.s3Check],
      execute: (identity, input) => verifyS3Endpoint(catalog, identity, input),
    },
  ];
}

async function registerLocalRoot(catalog: Catalog, identity: Identity, input: unknown) {
  return mapStorage(() =>
    catalog.artifacts.registerRoot(identity, input, checkArtifactRootRegistration),
  );
}

async function verifyS3Endpoint(catalog: Catalog, identity: Identity, input: unknown) {
  await catalog.checkAccess(identity);
  const request = S3CheckInputSchema.parse(input);
  return mapStorage(() => checkS3Profile(request));
}

async function writeLocalBytes(
  location: string,
  objectKey: string,
  bytes: Uint8Array,
): Promise<void> {
  const directory = await openArtifactDirectory(location);
  try {
    await writeOpenedObject(directory, objectKey, bytes);
  } finally {
    await directory.close();
  }
}

async function writeOpenedObject(
  directory: Awaited<ReturnType<typeof openArtifactDirectory>>,
  objectKey: string,
  bytes: Uint8Array,
): Promise<void> {
  const file = await createArtifactObject(directory, objectKey);
  try {
    if (bytes.length > 0) await file.write(bytes, 0, bytes.length, 0);
    await file.sync();
  } finally {
    await file.close();
  }
}

async function readLocalRange(
  location: string,
  objectKey: string,
  start: number,
  end: number | null,
  ifNoneMatch: string | null,
): Promise<ArtifactRangeRead> {
  const directory = await openArtifactDirectory(location);
  try {
    return await readArtifactRange(directory, objectKey, start, end, ifNoneMatch);
  } finally {
    await directory.close();
  }
}

async function mapStorage<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ArtifactStorageError)
      throw new CatalogError(ErrorCode.invalid, error.message);
    throw error;
  }
}
