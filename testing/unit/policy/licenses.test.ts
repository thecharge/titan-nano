import { expect, test } from "bun:test";
import { licenseProblems } from "../../../tooling/scripts/licenses.ts";
import { changedLicense, licenseFixture, reviewedLicense } from "../../factories/licenses.ts";

test.each(["MIT", "Apache-2.0"])(
  "retains declared terms and actual license text: %s",
  async (license) => {
    const result = await licenseFixture(license, "normal");
    expect(result.entries).toHaveLength(1);
    expect(result.problems).toEqual([]);
    expect(result.output).toContain(license);
    expect(result.output).toContain("Synthetic retained license text.");
    expect(result.output).toContain("Lock SHA256:");
    expect(result.output).not.toContain("\r");
    expect(result.output).not.toContain("text. \n");
  },
);

test.each(["MPL-2.0", "Artistic-2.0"])("accepts only the exact reviewed package: %s", (license) => {
  const { entry, reviews } = reviewedLicense(license);
  expect(licenseProblems([entry], reviews)).toEqual([]);
  expect(licenseProblems([entry])).toHaveLength(1);
});

test.each(["name", "version", "license", "text", "missing", "absent"])(
  "rejects stale reviewed content: %s",
  (field) => {
    const { changed, reviews } = changedLicense(field);
    expect(licenseProblems(field === "absent" ? [] : [changed], reviews)[0]).toContain(
      "saved review does not match",
    );
  },
);

test.each(["GPL-3.0-only", "UNLICENSED"])(
  "refuses reviews outside the reviewed terms: %s",
  (license) => {
    expect(() => reviewedLicense(license)).toThrow();
  },
);
test.each(["GPL-3.0-only", "UNLICENSED", "MIT AND GPL-3.0-only", ""])(
  "refuses unreviewed terms: %s",
  async (license) => {
    expect((await licenseFixture(license, "normal")).problems).toHaveLength(1);
  },
);
test.each(["MIT", "Apache-2.0"])("refuses a missing license text even for %s", async (license) => {
  expect((await licenseFixture(license, "missing")).problems[0]).toContain("missing license text");
});
test.each(["MIT", "Apache-2.0"])("retains named upstream license notices: %s", async (license) => {
  const result = await licenseFixture(license, "prefixed");
  expect(result.problems).toEqual([]);
  expect(result.output).toContain("ROME-LICENSE-MIT");
  expect(result.output).toContain("Synthetic retained license text.");
});
test.each(["symlink", "transitive"])(
  "refuses escaped license files and absent required dependencies: %s",
  async (mode) => {
    await expect(licenseFixture("MIT", mode)).rejects.toThrow();
  },
);
test.each(["UNLICENSED", "GPL-3.0-only"])(
  "does not trust a dependency that uses the workspace name: %s",
  async (license) => {
    const result = await licenseFixture(license, "spoof");
    expect(result.entries).toHaveLength(1);
    expect(result.problems).toHaveLength(1);
  },
);
test.each(["(MIT OR Apache-2.0)", "(MPL-2.0 OR Apache-2.0)"])(
  "permits an explicit Apache license choice: %s",
  (license) => {
    expect(
      licenseProblems([
        {
          name: "fixture",
          version: "1",
          license,
          texts: [{ file: "LICENSE", text: "Retained terms" }],
        },
      ]),
    ).toEqual([]);
  },
);

const toolEntry = { name: "dev-tool", version: "1.0.0", license: "MIT", texts: [] };
const toolException = { name: "dev-tool", version: "1.0.0", reason: "Development tool only." };

test("exempts a listed development tool from license and text rules", () => {
  expect(licenseProblems([toolEntry])).toHaveLength(1);
  expect(licenseProblems([toolEntry], [], [toolException])).toEqual([]);
  expect(licenseProblems([{ ...toolEntry, license: "GPL-3.0-only" }], [], [toolException])).toEqual(
    [],
  );
});

test("refuses an exception for a package that ships in the product", () => {
  const problems = licenseProblems([toolEntry], [], [toolException], new Set(["dev-tool@1.0.0"]));
  expect(problems.join("\n")).toContain("ships in the product");
  expect(problems.length).toBeGreaterThan(1);
});

test.each(["absent", "version"])("refuses a stale exception: %s", (mode) => {
  const entries = mode === "absent" ? [] : [{ ...toolEntry, version: "2.0.0" }];
  const problems = licenseProblems(entries, [], [toolException]);
  expect(problems.join("\n")).toContain("does not match an installed development package");
});

test("does not exempt other packages", () => {
  const other = { ...toolEntry, name: "other-tool" };
  expect(licenseProblems([toolEntry, other], [], [toolException])).toHaveLength(1);
});
