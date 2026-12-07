import { createHash } from "node:crypto";
import { opendir, realpath } from "node:fs/promises";
import { dirname, join, sep } from "node:path";
import { HookFile, LicensePolicy } from "@titan/constants";
import {
  LicenseMessages,
  licenseKey,
  licenseLock,
  licenseMissing,
  licenseRefusal,
  licenseReviewText,
  licenseSection,
  licenseText,
} from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import {
  type LicenseEntry,
  type LicenseException,
  LicenseExceptionsSchema,
  LicenseManifestSchema,
  type LicenseReview,
  LicenseReviewsSchema,
  type LicenseTexts,
} from "@titan/types";
import { readWorkspaces } from "./workspaces.ts";

async function dependency(
  directory: string,
  name: string,
  optional: boolean,
): Promise<string | null> {
  let parent = directory;
  for (let depth = 0; depth < LicensePolicy.parentDepth; depth++) {
    const path = await realpath(join(parent, LicensePolicy.dependencies, name)).catch(() => null);
    if (path) return path;
    const next = dirname(parent);
    if (next === parent) break;
    parent = next;
  }
  if (optional) return null;
  throw new Error(licenseMissing(name));
}
async function licenseTexts(directory: string) {
  const entries: string[] = [];
  let count = 0;
  for await (const entry of await opendir(directory)) {
    if (++count > LicensePolicy.directoryEntries) throw new Error(LicenseMessages.limit);
    if (!entry.isDirectory() && LicensePolicy.filePattern.test(entry.name))
      entries.push(entry.name);
  }
  const results: LicenseTexts = [];
  for (const file of entries.filter((entry) => LicensePolicy.filePattern.test(entry)).sort()) {
    const path = join(directory, file);
    if ((await realpath(path)) !== path) throw new Error(LicenseMessages.limit);
    const text = (await readFileBytes(path, LicensePolicy.fileBytes)).toString();
    if (text.trim()) results.push({ file, text });
  }
  return results;
}
export async function dependencyLicenses(root: string, development = false) {
  const workspaces = await readWorkspaces(root);
  const own = new Set<string>();
  for (const entry of workspaces) own.add(await realpath(join(root, entry.directory)));
  const seeds =
    development || workspaces.length === 1
      ? workspaces
      : workspaces.filter((entry) =>
          LicensePolicy.prefixes.some((prefix) =>
            entry.directory.replaceAll(sep, LicensePolicy.slash).startsWith(prefix),
          ),
        );
  const pending = seeds.map((entry) => join(root, entry.directory));
  const seen = new Set<string>();
  const entries: LicenseEntry[] = [];
  let total = 0;
  while (pending.length) {
    const directory = await realpath(pending.shift() ?? root);
    if (seen.has(directory)) continue;
    seen.add(directory);
    if (seen.size > LicensePolicy.packages || pending.length > LicensePolicy.packages)
      throw new Error(LicenseMessages.limit);
    const raw = JSON.parse(
      (await readFileBytes(join(directory, HookFile.Manifest), LicensePolicy.fileBytes)).toString(),
    );
    const manifest = LicenseManifestSchema.parse(raw);
    if (!own.has(directory)) {
      const license = manifest.license ?? LicensePolicy.empty;
      const texts = await licenseTexts(directory);
      total += texts.reduce((size, entry) => size + Buffer.byteLength(entry.text), 0);
      checkTotalBytes(total);
      entries.push({ name: manifest.name, version: manifest.version, license, texts });
    }
    const dev = development && own.has(directory) ? manifest.devDependencies : {};
    const requested = Object.keys({
      ...manifest.dependencies,
      ...manifest.optionalDependencies,
      ...manifest.peerDependencies,
      ...dev,
    });
    await queueDependencies(directory, manifest, requested, seen, pending);
  }
  return entries.sort((a, b) =>
    licenseKey(a.name, a.version).localeCompare(
      licenseKey(b.name, b.version),
      LicensePolicy.locale,
    ),
  );
}
function checkTotalBytes(total: number): void {
  if (total > LicensePolicy.totalBytes) throw new Error(LicenseMessages.limit);
}

async function queueDependencies(
  directory: string,
  manifest: ReturnType<typeof LicenseManifestSchema.parse>,
  requested: readonly string[],
  seen: ReadonlySet<string>,
  pending: string[],
): Promise<void> {
  for (const name of requested) {
    const optional =
      name in manifest.optionalDependencies ||
      manifest.peerDependenciesMeta[name]?.optional === true;
    const path = await dependency(directory, name, optional);
    if (path && !seen.has(path) && !pending.includes(path)) pending.push(path);
    if (pending.length > LicensePolicy.packages) throw new Error(LicenseMessages.limit);
  }
}
export async function dependencyNotices(root: string): Promise<Buffer> {
  const entries = await dependencyLicenses(root);
  const reviews = await readLicenseReviews(root);
  const lock = await readFileBytes(join(root, LicensePolicy.lock), LicensePolicy.totalBytes);
  const digest = createHash(LicensePolicy.hash).update(lock).digest(LicensePolicy.encoding);
  return Buffer.from(
    LicenseMessages.header +
      licenseLock(digest) +
      entries
        .map(
          (entry) =>
            LicensePolicy.separator +
            licenseSection(entry.name, entry.version, entry.license) +
            reviewNotice(entry, reviews) +
            entry.texts
              .map((text) => licenseText(text.file, text.text))
              .join(LicensePolicy.newline),
        )
        .join(LicensePolicy.newline),
  );
}

export function licenseDigest(entry: LicenseEntry): string {
  return createHash(LicensePolicy.hash)
    .update(JSON.stringify(entry))
    .digest(LicensePolicy.encoding);
}

export async function readLicenseReviews(root: string): Promise<LicenseReview[]> {
  try {
    return LicenseReviewsSchema.parse(
      JSON.parse(
        (
          await readFileBytes(join(root, LicensePolicy.reviews), LicensePolicy.fileBytes)
        ).toString(),
      ),
    );
  } catch (error) {
    if (
      error instanceof Error &&
      Reflect.get(error, LicensePolicy.errorCode) === LicensePolicy.missing
    )
      return [];
    throw error;
  }
}

export async function readLicenseExceptions(root: string): Promise<LicenseException[]> {
  try {
    return LicenseExceptionsSchema.parse(
      JSON.parse(
        (
          await readFileBytes(join(root, LicensePolicy.exceptions), LicensePolicy.fileBytes)
        ).toString(),
      ),
    );
  } catch (error) {
    if (
      error instanceof Error &&
      Reflect.get(error, LicensePolicy.errorCode) === LicensePolicy.missing
    )
      return [];
    throw error;
  }
}

function reviewNotice(entry: LicenseEntry, reviews: readonly LicenseReview[]): string {
  const review = reviews.find(
    (item) =>
      item.name === entry.name &&
      item.version === entry.version &&
      item.license === entry.license &&
      item.digest === licenseDigest(entry),
  );
  return review
    ? licenseReviewText(review.source, review.terms, review.conditions)
    : LicensePolicy.empty;
}

export function licenseProblems(
  entries: readonly LicenseEntry[],
  reviews: readonly LicenseReview[] = [],
  exceptions: readonly LicenseException[] = [],
  product: ReadonlySet<string> = new Set(),
): string[] {
  const excepted = (entry: LicenseEntry): boolean =>
    exceptions.some((item) => item.name === entry.name && item.version === entry.version) &&
    !product.has(licenseKey(entry.name, entry.version));
  const misplaced = exceptions.flatMap((item) => {
    const key = licenseKey(item.name, item.version);
    if (product.has(key))
      return [licenseRefusal(item.name, item.version, LicenseMessages.productException)];
    return entries.some((entry) => entry.name === item.name && entry.version === item.version)
      ? []
      : [licenseRefusal(item.name, item.version, LicenseMessages.staleException)];
  });
  const stale = reviews
    .filter(
      (review) =>
        !entries.some(
          (entry) =>
            entry.name === review.name &&
            entry.version === review.version &&
            entry.license === review.license &&
            licenseDigest(entry) === review.digest,
        ),
    )
    .map((review) => licenseRefusal(review.name, review.version, LicenseMessages.staleReview));
  return stale.concat(misplaced).concat(
    entries
      .filter((entry) => !excepted(entry))
      .flatMap((entry) => {
        const problems: string[] = [];
        if (!LicensePolicy.allowed.has(entry.license) && !reviewNotice(entry, reviews))
          problems.push(licenseRefusal(entry.name, entry.version, entry.license));
        if (!entry.texts.length)
          problems.push(licenseRefusal(entry.name, entry.version, LicenseMessages.missingText));
        return problems;
      }),
  );
}
