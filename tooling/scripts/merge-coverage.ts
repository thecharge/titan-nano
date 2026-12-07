import { LcovTag, ShardSettings, TextSymbol } from "@titan/constants";
import type { MergedCoverage as Merged } from "@titan/types";

function recordFor(files: Map<string, Merged>, name: string): Merged {
  const found = files.get(name) ?? { lines: new Map(), functions: new Map() };
  files.set(name, found);
  return found;
}

function tagged(tag: string, ...parts: (string | number)[]): string {
  return tag + parts.join(ShardSettings.comma);
}

function add(map: Map<string, number>, key: string, hits: number): void {
  map.set(key, (map.get(key) ?? 0) + hits);
}

function readLine(current: Merged, line: string): void {
  if (line.startsWith(LcovTag.Line)) {
    const [number = TextSymbol.Empty, hits = ShardSettings.zero] = line
      .slice(LcovTag.Line.length)
      .split(ShardSettings.comma);
    add(current.lines, number, Number(hits));
  }
  if (line.startsWith(ShardSettings.functionName)) {
    const name = line.slice(ShardSettings.functionName.length);
    current.functions.set(name.slice(name.indexOf(ShardSettings.comma) + 1), 0);
  }
  if (line.startsWith(ShardSettings.functionHits)) {
    const [hits = ShardSettings.zero, name = TextSymbol.Empty] = line
      .slice(ShardSettings.functionHits.length)
      .split(ShardSettings.comma);
    add(current.functions, name, Number(hits));
  }
}

function readReport(files: Map<string, Merged>, report: string): void {
  let current: Merged | undefined;
  for (const line of report.split(ShardSettings.newline)) {
    if (line.startsWith(LcovTag.Source))
      current = recordFor(files, line.slice(LcovTag.Source.length));
    else if (line === LcovTag.End) current = undefined;
    else if (current) readLine(current, line);
  }
}

function writeRecord(output: string[], name: string, record: Merged): void {
  output.push(LcovTag.Source + name);
  for (const function_ of record.functions.keys())
    output.push(tagged(ShardSettings.functionName, ShardSettings.zero, function_));
  for (const [function_, hits] of record.functions)
    output.push(tagged(ShardSettings.functionHits, hits, function_));
  const covered = [...record.functions.values()].filter((hits) => hits > 0).length;
  output.push(tagged(LcovTag.FunctionsFound, record.functions.size));
  output.push(tagged(LcovTag.FunctionsHit, covered));
  for (const [number, hits] of [...record.lines].sort((a, b) => Number(a[0]) - Number(b[0])))
    output.push(tagged(LcovTag.Line, number, hits));
  const hitLines = [...record.lines.values()].filter((hits) => hits > 0).length;
  output.push(tagged(ShardSettings.linesFound, record.lines.size));
  output.push(tagged(ShardSettings.linesHit, hitLines));
  output.push(LcovTag.End);
}

export function mergeCoverage(reports: readonly string[]): string {
  const files = new Map<string, Merged>();
  for (const report of reports) readReport(files, report);
  const output: string[] = [];
  for (const [name, record] of files) writeRecord(output, name, record);
  return output.join(ShardSettings.newline) + ShardSettings.newline;
}
