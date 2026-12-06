import { ArtifactStorageCode } from "@titan/constants";

export const ArtifactStorageMessages = {
  [ArtifactStorageCode.InvalidFile]: "The transfer needs a new empty regular file.",
  [ArtifactStorageCode.InvalidRoot]:
    "The artifact root must be a checked folder without symbolic links.",
  [ArtifactStorageCode.InvalidObject]:
    "The artifact object must be a private regular file with an opaque key.",
  [ArtifactStorageCode.Size]: "The received file size does not match the declared size.",
  [ArtifactStorageCode.Checksum]:
    "The received file checksum does not match the declared checksum.",
  [ArtifactStorageCode.Empty]: "The transfer sent too many empty chunks without progress.",
  [ArtifactStorageCode.Cancelled]: "The transfer was cancelled.",
  [ArtifactStorageCode.Deadline]: "The transfer exceeded its time limit.",
  [ArtifactStorageCode.Io]: "The artifact file operation failed.",
} as const;

export const ArtifactRootMessages = {
  capacity: "The installation has reached its artifact root limit.",
  changed: "The registered artifact folder identity changed.",
} as const;
export const ArtifactOperationMessages = {
  registerRoot:
    "Register an owner-approved local artifact folder after checking scope and filesystem boundaries.",
  root: "Read an artifact root record in the current user or project space without private host paths.",
  roots: "List bounded artifact root records in the current user or project space.",
  read: "Read scoped artifact metadata without private storage keys.",
  list: "Search and page artifact metadata in the current user or project space.",
  revision:
    "Read checked facts for a ready artifact revision. This operation does not download file bytes.",
} as const;
