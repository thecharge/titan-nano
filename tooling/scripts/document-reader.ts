import { DocumentCheck, FileEncoding } from "@titan/constants";
import { documentCheckLimit } from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import type { DocumentReader } from "@titan/types";

export function documentReader(): DocumentReader {
  let count = 0;
  let bytes = 0;
  return async (path) => {
    if (count >= DocumentCheck.Files || bytes >= DocumentCheck.TotalBytes)
      throw new Error(documentCheckLimit);
    const content = await readFileBytes(
      path,
      Math.min(DocumentCheck.FileBytes, DocumentCheck.TotalBytes - bytes),
    );
    count++;
    bytes += content.length;
    return content.toString(FileEncoding.Utf8);
  };
}
