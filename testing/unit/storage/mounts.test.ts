import { expect, test } from "bun:test";
import { ArtifactMountSettings } from "@titan/constants";
import {
  artifactMountPosition,
  artifactMountsOverlap,
  findArtifactMount,
  parseArtifactMounts,
} from "@titan/storage";
import {
  artifactMountLine,
  artifactMountLongLine,
  artifactMountTable,
  invalidMountSources,
  mountParsingCases,
} from "../../factories/artifact-mounts.ts";

test.each(mountParsingCases)(
  "reads bounded kernel mount records: $point",
  ({ source, root, point }) => {
    expect(parseArtifactMounts(Buffer.from(source))).toEqual([
      { id: "1", device: "8:1", root, point },
    ]);
  },
);
test.each(invalidMountSources)("refuses malformed or duplicate mount records: %#", (source) => {
  expect(() => parseArtifactMounts(Buffer.from(source))).toThrow();
});
test.each([4095, 4096])("accepts bounded mount inventories: %s", (count) => {
  expect(parseArtifactMounts(artifactMountTable(count))).toHaveLength(count);
});
test.each([4097, 4098])("refuses excess mount inventories: %s", (count) => {
  expect(() => parseArtifactMounts(artifactMountTable(count))).toThrow();
});
test.each([65535, 65536])("accepts bounded mount lines: %s", (bytes) => {
  expect(parseArtifactMounts(artifactMountLongLine(bytes))).toHaveLength(1);
});
test.each([65537, 65538])("refuses excess mount lines: %s", (bytes) => {
  expect(() => parseArtifactMounts(artifactMountLongLine(bytes))).toThrow();
});
test.each([1, 2])("refuses excess mount bytes: %s", (extra) => {
  expect(() =>
    parseArtifactMounts(Buffer.alloc(ArtifactMountSettings.tableBytes + extra)),
  ).toThrow();
});
test.each(["1", "2"])("finds a descriptor's exact mount: %s", (id) => {
  expect(
    findArtifactMount(
      Buffer.from(`pos:\t0\nmnt_id:\t${id}\n`),
      Buffer.from(artifactMountLine("1") + artifactMountLine("2")),
    ).id,
  ).toBe(id);
});
test.each(["pos:\t0\n", "mnt_id:\t3\n", "mnt_id:\t1\nmnt_id:\t2\n", "x".repeat(4097)])(
  "refuses ambiguous or missing descriptor mounts: %#",
  (source) => {
    expect(() =>
      findArtifactMount(Buffer.from(source), Buffer.from(artifactMountLine())),
    ).toThrow();
  },
);
test.each([
  {
    root: "/private/user",
    point: "/mnt/user",
    path: "/mnt/user/notes",
    location: "/private/user/notes",
  },
  { root: "/private/user/notes", point: "/alias", path: "/alias", location: "/private/user/notes" },
])("maps a bind mount to its backing location: $point", ({ root, point, path, location }) => {
  expect(artifactMountPosition({ id: "1", device: "8:1", root, point }, path)).toEqual({
    device: "8:1",
    location,
  });
});
test.each(["/elsewhere", "/mnt/user/../private", "relative", "/mnt/user-extra"])(
  "refuses a path outside its selected mount: %s",
  (path) => {
    expect(() =>
      artifactMountPosition({ id: "1", device: "8:1", root: "/private", point: "/mnt/user" }, path),
    ).toThrow();
  },
);
test.each([
  { left: "/private/user", right: "/private/user/notes", device: "8:1", overlap: true },
  { left: "/private/user/notes", right: "/private/user", device: "8:1", overlap: true },
  { left: "/private/user", right: "/private/user", device: "8:1", overlap: true },
  { left: "/", right: "/private", device: "8:1", overlap: true },
  { left: "/private/user", right: "/private/user-extra", device: "8:1", overlap: false },
  { left: "/private/user", right: "/private/project", device: "8:1", overlap: false },
  { left: "/private/user", right: "/private/user", device: "8:2", overlap: false },
])("checks backing mount overlap: $left $right $device", ({ left, right, device, overlap }) => {
  expect(
    artifactMountsOverlap({ device: "8:1", location: left }, { device, location: right }),
  ).toBe(overlap);
});
