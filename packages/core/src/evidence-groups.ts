import { TextSymbol } from "@titan/constants";
import { type EvidenceGroup, EvidenceGroupingSchema } from "@titan/types";

function root(parents: Map<string, string>, identity: string): string {
  let parent = parents.get(identity);
  while (parent !== undefined) {
    identity = parent;
    parent = parents.get(identity);
  }
  return identity;
}

function merge(
  parents: Map<string, string>,
  seen: Map<string, string>,
  token: string,
  identity: string,
): void {
  const prior = seen.get(token);
  if (prior === undefined) {
    seen.set(token, identity);
    return;
  }
  const left = root(parents, prior);
  const right = root(parents, identity);
  if (left !== right) parents.set(right, left);
}

export function independentEvidenceGroups(input: unknown): EvidenceGroup[] {
  const sources = EvidenceGroupingSchema.parse(input);
  const parents = new Map<string, string>();
  const origins = new Map<string, string>();
  const digests = new Map<string, string>();
  for (const source of sources) {
    merge(parents, digests, source.digest, source.id);
    for (const origin of source.origins) merge(parents, origins, origin, source.id);
  }
  const components = new Map<string, EvidenceGroup>();
  for (const source of sources) {
    const identity = root(parents, source.id);
    const group = components.get(identity) ?? { sources: [], eligible: [] };
    group.sources.push(source.id);
    if (source.eligible) group.eligible.push(source.id);
    components.set(identity, group);
  }
  const groups = [...components.values()].filter((group) => group.eligible.length);
  for (const group of groups) {
    group.sources.sort();
    group.eligible.sort();
  }
  return groups.sort((left, right) =>
    (left.sources[0] ?? TextSymbol.Empty).localeCompare(right.sources[0] ?? TextSymbol.Empty),
  );
}
