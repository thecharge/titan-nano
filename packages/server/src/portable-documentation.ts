import { lstat } from "node:fs/promises";
import { documentationPaths } from "@titan/config";
import { ErrorCode, LifecycleContainer, PortableDocumentationSettings } from "@titan/constants";
import { readFileBytes } from "@titan/streams";
import { type PortableDocumentationCache, PortableDocumentationSchema } from "@titan/types";

let cache: PortableDocumentationCache | undefined;
export async function portableDocumentation() {
  const path = documentationPaths().archive;
  if (path === null) return null;
  const state = await lstat(path).catch((error: unknown) => {
    if (
      error instanceof Error &&
      Reflect.get(error, LifecycleContainer.errorCode) === LifecycleContainer.missing
    )
      return null;
    throw error;
  });
  if (state === null) return null;
  if (!state.isFile() || state.isSymbolicLink()) throw new Error(ErrorCode.invalid);
  const stamp = JSON.stringify([path, state.mtimeMs, state.size]);
  if (cache?.stamp !== stamp)
    cache = {
      stamp,
      result: readFileBytes(path, PortableDocumentationSettings.maximumBytes)
        .then((bytes) => PortableDocumentationSchema.parse(JSON.parse(bytes.toString())))
        .catch((error: unknown) => {
          if (cache?.stamp === stamp) cache = undefined;
          throw new Error(ErrorCode.internal, { cause: error });
        }),
    };
  return cache.result;
}
