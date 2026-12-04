import { expect, test } from "bun:test";
import { resolve } from "node:path";
import { leaseProofConfiguration, leaseProofEnvironment } from "@titan/config";
import { defaultLeaseToolLookup } from "../../factories/lease-proof.ts";

test.each(["./checked-tools", "../checked-tools"])(
  "uses the explicit proof tool folder: %s",
  (directory) => {
    expect(leaseProofConfiguration(["--toolchain", directory])).toBe(resolve(directory));
  },
);
test.each(["./configured-tools", "../configured-tools"])(
  "uses the configured proof tool folder: %s",
  (directory) => {
    expect(leaseProofConfiguration([], () => null, directory)).toBe(resolve(directory));
  },
);
test.each(["/checked/dafny", "/another/dafny"])(
  "locates the proof tool without reading project files: %s",
  (tool) => {
    expect(leaseProofConfiguration([], () => tool, "")).toBe(resolve(tool, ".."));
  },
);
test.each([{ args: [] }, { args: ["--toolchain"] }])(
  "refuses a missing proof tool: %#",
  ({ args }) => {
    expect(() => leaseProofConfiguration(args, () => null, "")).toThrow();
  },
);
test.each([{ args: ["--skip"] }, { args: ["--toolchain", ""] }])(
  "refuses invalid proof arguments: %#",
  ({ args }) => {
    expect(() => leaseProofConfiguration(args)).toThrow();
  },
);
test.each(["DOTNET_PROCESSOR_COUNT", "DOTNET_SYSTEM_GLOBALIZATION_INVARIANT"])(
  "bounds the proof runtime: %s",
  (name) => {
    expect(leaseProofEnvironment()[name]).toBe(name === "DOTNET_PROCESSOR_COUNT" ? "2" : "1");
  },
);
test("uses the normal executable lookup when no folder is given", () => {
  const result = defaultLeaseToolLookup();
  expect(result.actual).toBe(result.expected);
});
