import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { leaseProofConfiguration } from "@titan/config";
import { LeaseProof } from "@titan/constants";
import { type LeaseCheck, LeaseCheckSchema, LeaseProofReportSchema } from "@titan/types";
import { checkedLeaseToolchain } from "../../tooling/scripts/lease-proof-tool.ts";
import { stageGuide } from "./documentation.ts";
import { workspaceRoot } from "./paths.ts";

function leaseInput(change: Partial<LeaseCheck> = {}): LeaseCheck {
  return LeaseCheckSchema.parse({
    running: true,
    actor: "owner",
    caller: "owner",
    session: "session",
    expectedSession: "session",
    token: "token",
    expectedToken: "token",
    expiresAt: 200n,
    now: 100n,
    startedAt: 0n,
    maximumRuntime: 1000n,
    ...change,
  });
}

export async function changedLeaseTool(mode: string): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), "titan-invalid-proof-"));
  try {
    if (mode === "file") await writeFile(join(directory, "unexpected"), "not the checked tool");
    if (mode === "link") await symlink(directory, join(directory, "loop"));
    if (mode === "depth")
      await mkdir(
        join(directory, ...Array.from({ length: LeaseProof.toolDepth + 1 }, () => "nested")),
        { recursive: true },
      );
    await checkedLeaseToolchain(directory);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export async function leaseProofCommand() {
  const child = Bun.spawn([process.execPath, "run", "check:formal"], {
    cwd: workspaceRoot,
    stdout: "ignore",
    stderr: "inherit",
    timeout: 90000,
  });
  try {
    if ((await child.exited) !== 0 || child.signalCode)
      throw new Error("The formal check command failed.");
    return LeaseProofReportSchema.parse(
      JSON.parse(await readFile(resolve(workspaceRoot, LeaseProof.output), "utf8")),
    );
  } finally {
    child.kill();
    await child.exited;
  }
}

export async function stageLeaseProofGuide(sourceHash: string) {
  await stageGuide("lease-formal-check", [
    "The public command proved the lease decision and found no audit warnings.",
    "Five weakened rules failed their required properties and produced solver model output.",
    "Built TypeScript checks rejected five unsafe inputs. Each weakened rule accepted its matching unsafe input.",
    "An input above the JavaScript safe integer range passed through exact BigInt checks.",
    `Lease source SHA-256: \`${sourceHash}\`.`,
    "This check does not prove database transactions, distributed coordination, or the complete service.",
  ]);
}

export const validLeaseChecks = [
  { name: "ordinary", input: leaseInput() },
  {
    name: "exact integers beyond JavaScript numbers",
    input: leaseInput({
      expiresAt: 9007199254740995n,
      now: 9007199254740994n,
      startedAt: 9007199254740993n,
      maximumRuntime: 2n,
    }),
  },
];
export const refusedLeaseChecks = [
  { name: "stopped", input: leaseInput({ running: false }) },
  { name: "other person", input: leaseInput({ actor: "other" }) },
  { name: "other session", input: leaseInput({ session: "other" }) },
  { name: "other token", input: leaseInput({ token: "other" }) },
  { name: "negative clock", input: leaseInput({ now: -1n }) },
  { name: "negative start", input: leaseInput({ startedAt: -1n }) },
  { name: "future start", input: leaseInput({ startedAt: 101n }) },
  { name: "zero budget", input: leaseInput({ maximumRuntime: 0n }) },
  { name: "expired", input: leaseInput({ expiresAt: 100n }) },
  { name: "run deadline", input: leaseInput({ maximumRuntime: 100n }) },
];

export async function leaseSources() {
  const source = await readFile(resolve(workspaceRoot, LeaseProof.source), "utf8");
  const template = await readFile(resolve(workspaceRoot, LeaseProof.template), "utf8");
  return { source, template };
}

export function defaultLeaseToolLookup() {
  const found = Bun.which(LeaseProof.executable);
  try {
    return {
      actual: leaseProofConfiguration([], undefined, ""),
      expected: found ? resolve(found, "..") : null,
    };
  } catch {
    return { actual: null, expected: found ? resolve(found, "..") : null };
  }
}

export const invalidLeaseExpressions = [
  "Date.now() > 0",
  "input.now > 0",
  "input.now + input.startedAt > 0n",
  "input.unknown > 0n",
  "other.running",
  "input[input.token]",
  "input.token == input.expectedToken",
  "input.now > -1n",
  `${"(".repeat(LeaseProof.maximumDepth + 1)}input.running${")".repeat(LeaseProof.maximumDepth + 1)}`,
];
export const invalidLeaseSources = [
  "",
  "export function acceptLease() { return true; }",
  'import type { Other } from "@titan/types"; export function acceptLease(input: Other): boolean { return input.running; }',
  'import type { LeaseCheck } from "untrusted"; export function acceptLease(input: LeaseCheck): boolean { return input.running; }',
  'import { LeaseCheck } from "@titan/types"; export function acceptLease(input: LeaseCheck): boolean { return input.running; }',
  'import type { LeaseCheck as Other } from "@titan/types"; export function acceptLease(input: Other): boolean { return input.running; }',
  'import type Other from "@titan/types"; export function acceptLease(input: Other): boolean { return input.running; }',
  'import type { LeaseCheck } from "@titan/types"; export async function acceptLease(input: LeaseCheck): boolean { return input.running; }',
  'import type { LeaseCheck } from "@titan/types"; export function acceptLease(input: LeaseCheck): boolean { return input.running; } export const another = 1;',
  'import type { LeaseCheck } from "@titan/types"; export function acceptLease(input: LeaseCheck): boolean { const extra = 1; return input.running; }',
  'import type { LeaseCheck } from "@titan/types"; export function acceptLease(input: LeaseCheck = other): boolean { return input.running; }',
  " ".repeat(LeaseProof.maximumBytes + 1),
];
