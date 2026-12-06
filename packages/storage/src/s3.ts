import { createHash } from "node:crypto";
import {
  ArtifactStorageCode,
  ArtifactTransferLimits,
  ServerSettings,
  Text,
} from "@titan/constants";
import type { S3CheckInput, S3CheckResult } from "@titan/types";
import { ArtifactStorageError } from "./errors.ts";

function validateEndpoint(endpoint: string): URL {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
  }
  const safeProtocol =
    url.protocol === ArtifactTransferLimits.https ||
    (url.protocol === ArtifactTransferLimits.http && ServerSettings.localHosts.has(url.hostname));
  if (!safeProtocol || url.username || url.password || url.search || url.hash)
    throw new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
  return url;
}

export async function checkS3Profile(
  profile: S3CheckInput,
  transport: typeof fetch = fetch,
): Promise<S3CheckResult> {
  const base = validateEndpoint(profile.endpoint);
  const probeKey = `${profile.bucket}${ArtifactTransferLimits.slash}${ArtifactTransferLimits.probePrefix}${crypto.randomUUID()}`;
  const target = new URL(probeKey, base);
  const probeBytes = Buffer.from(ArtifactTransferLimits.probePayload, ArtifactTransferLimits.utf8);
  const expectedChecksum = createHash(Text.sha256).update(probeBytes).digest(Text.hex);
  const putReply = await transport(target, {
    method: ArtifactTransferLimits.putMethod,
    headers: { [ArtifactTransferLimits.checksumHeader]: expectedChecksum },
    body: probeBytes,
  });
  if (!putReply.ok) throw new ArtifactStorageError(ArtifactStorageCode.Io);
  const headReply = await transport(target, { method: ArtifactTransferLimits.headMethod });
  const etag = headReply.headers.get(ArtifactTransferLimits.etagHeader) ?? Text.empty;
  if (!headReply.ok || !etag.includes(expectedChecksum))
    throw new ArtifactStorageError(ArtifactStorageCode.Io);
  const rangeReply = await transport(target, {
    method: ServerSettings.get,
    headers: { [ArtifactTransferLimits.rangeHeader]: ArtifactTransferLimits.probeRange },
  });
  const ranged = Buffer.from(await rangeReply.arrayBuffer()).toString(ArtifactTransferLimits.utf8);
  if (
    rangeReply.status !== ArtifactTransferLimits.partialStatus ||
    ranged !== ArtifactTransferLimits.probeSlice
  )
    throw new ArtifactStorageError(ArtifactStorageCode.Io);
  const delReply = await transport(target, { method: ArtifactTransferLimits.deleteMethod });
  if (!delReply.ok) throw new ArtifactStorageError(ArtifactStorageCode.Io);
  return {
    provider: profile.provider,
    endpoint: base.origin,
    bucket: profile.bucket,
    verified: true,
    supportsRange: true,
    checksumVerified: true,
  };
}
