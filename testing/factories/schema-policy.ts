import { DataSchemaRule } from "@titan/constants";

export const executableSchemaCases = [
  "export interface Contract { read(): string; }",
  "export type Contract = { read: () => string };",
  "export type Contract = { result: Promise<string> };",
  "export type Contract = { result: PromiseLike<string> };",
  "export type Contract = { result: Generator<string> };",
  "export type Contract = { result: AsyncGenerator<string> };",
  "export type Contract = { result: AsyncIterable<string> };",
  "export type Contract = { run: Function };",
  "export type Contract = { create: new () => string };",
  "export type Contract = { runs: (() => string)[] };",
  "export type Contract = { run: readonly [action: () => string] };",
  "export type Contract = { run: [(() => string)?] };",
  "export type Contract = { run: [...(() => string)[]] };",
  "export type Contract = { run: (() => string) | string };",
  "export type Contract = { run: (() => string) & string };",
  "interface Base { run(): string; } export interface Contract extends Base { value: string; }",
  "type Action = () => string; export type Contract = { action: Action };",
  "interface Base { run(): string; } interface Base { value: string; } export type Contract = { base: Base };",
  "export interface Contract { value; }",
];

export const plainDataSchemaCases = [
  "export interface Record { value: string; }",
  "export type Record = { values: readonly string[] };",
  "export type Record = { values: [key: string, value?: number] };",
  "export type Record = { values: [string, ...number[]] };",
  "export type Record = { value: string | null };",
  "export type Record = { value: string & unknown };",
  "export type Record = { value: UnknownData };",
  "export type Record = { self: Record };",
  "export type Record = { value: z.infer<typeof Schema> };",
  "export type Record = { value: z.input<typeof Schema> };",
  "export type Record = { value: z.output<typeof Schema> };",
  "class Promise {} export type Record = { value: Promise };",
  "enum Function { Value } export type Record = { value: Function };",
  "import Promise = External.Promise; export type Record = { value: Promise };",
  "import { Promise } from 'external'; export type Record = { value: Promise };",
  "import Promise from 'external'; export type Record = { value: Promise };",
  "import * as Promise from 'external'; export type Record = { value: Promise };",
  "import * as Function from 'external'; export type Record = { value: Function };",
];

export const anonymousDataSchemaCases = [
  "export function read(value: { name: string }) {}",
  "export const value = input as { name: string };",
];

export const importedSchemaCases = [
  {
    name: "named-executable",
    base: "export interface Contract { run(): string; }",
    source: "import { Contract } from './base.ts'; export type Record = { value: Contract };",
    names: [],
  },
  {
    name: "aliased-executable",
    base: "export type Contract = () => string;",
    source:
      "import { Contract as Action } from './base.ts'; export type Record = { value: Action };",
    names: [],
  },
  {
    name: "namespace-executable",
    base: "export interface Contract { run(): string; }",
    source: "import * as Shared from './base.ts'; export type Record = { value: Shared.Contract };",
    names: [],
  },
  {
    name: "default-executable",
    base: "export default interface Contract { run(): string; }",
    source: "import Action from './base.ts'; export type Record = { value: Action };",
    names: [],
  },
  {
    name: "named-data",
    base: "export interface Data { value: string; }",
    source: "import { Data } from './base.ts'; export type Record = { value: Data };",
    names: ["Data", "Record"],
  },
  {
    name: "namespace-data",
    base: "export interface Data { value: string; }",
    source: "import * as Shared from './base.ts'; export type Record = { value: Shared.Data };",
    names: ["Data", "Record"],
  },
  {
    name: "default-data",
    base: "export default interface Data { value: string; }",
    source: "import Data from './base.ts'; export type Record = { value: Data };",
    names: ["Data", "Record"],
  },
  {
    name: "unresolved-import",
    base: "export interface Data { value: string; }",
    source: "import { Other } from './base.ts'; export type Record = { value: Other };",
    names: ["Data", "Record"],
  },
  {
    name: "unrelated-namespace",
    base: "export interface Data { value: string; }",
    source: "import * as Shared from './base.ts'; export type Record = { value: Elsewhere.Data };",
    names: ["Data", "Record"],
  },
  {
    name: "side-effect-import",
    base: "export interface Data { value: string; }",
    source: "import './base.ts'; export type Record = { value: Unknown };",
    names: ["Data", "Record"],
  },
];

export const validSchemaDeclarationCounts = [
  DataSchemaRule.MaximumDeclarations - 1,
  DataSchemaRule.MaximumDeclarations,
];
export const invalidSchemaDeclarationCounts = [
  DataSchemaRule.MaximumDeclarations + 1,
  DataSchemaRule.MaximumDeclarations + 2,
];

export function declarationLimitSource(count: number) {
  return { "fixture.ts": "interface Contract { run(): void; }\n".repeat(count) };
}
