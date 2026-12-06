import { beforeAll, expect, test } from "bun:test";
import { ArtifactStorageCode, ErrorCode } from "@titan/constants";
import {
  artifactChecksum,
  rejectedArtifact,
  savedArtifact,
} from "../../factories/artifact-bytes.ts";
import {
  artifactMetadataDashboard,
  artifactRootDashboard,
} from "../../factories/artifact-dashboard.ts";
import {
  anchoredArtifactDirectory,
  rejectedArtifactDirectory,
} from "../../factories/artifact-directories.ts";
import { artifactIndexJourney, refusedArtifactIndex } from "../../factories/artifact-index.ts";
import { mountedArtifactRoots } from "../../factories/artifact-mounts.ts";
import { refusedArtifactObject, savedArtifactObject } from "../../factories/artifact-objects.ts";
import {
  artifactRegistrationAuthority,
  artifactRegistrationJourney,
} from "../../factories/artifact-registration.ts";
import { artifactRootPair } from "../../factories/artifact-roots.ts";
import {
  artifactMetadataService,
  artifactRootService,
  refusedArtifactService,
  refusedRootService,
} from "../../factories/artifact-service.ts";
import { fileServerJourney, sourceFileCommand } from "../../factories/file-configuration.ts";
import { fixtureWorkspaceExists } from "../../factories/fixture-cleanup.ts";
import { fixtureCleanupJourney } from "../../factories/fixture-cleanup-cases.ts";
import {
  packageDocumentationJourney,
  packageGuideCases,
  writePackageGuide,
} from "../../factories/package-guides.ts";

let observed: Awaited<ReturnType<typeof packageDocumentationJourney>>;
let checkedCleanup = 0;
let checkedStartup = 0;
let checkedArtifacts = 0;
let checkedRoots = 0;
let checkedObjects = 0;
let checkedSeparation = 0;
let checkedIndex = 0;
let checkedRegistration = 0;
let checkedMounts = 0;
let checkedService = 0;
let checkedBrowser = 0;
beforeAll(async () => {
  observed = await packageDocumentationJourney();
}, 15000);

test.each([
  { mode: "seeded", failures: 0 },
  { mode: "stop-error", failures: 1 },
])("checks test data cleanup before guide output: $mode", async ({ mode, failures }) => {
  expect(await fixtureCleanupJourney(mode)).toEqual({
    removed: true,
    preserved: true,
    sameClose: true,
    failures,
    unexpected: false,
  });
  checkedCleanup++;
});

test.each(["local", "container"])(
  "checks file startup cleanup before guide output: %s",
  async (mode) => {
    const source = await sourceFileCommand(mode);
    expect(source.code).toBe(0);
    expect(source.workspaceId).not.toBeNull();
    expect(await fixtureWorkspaceExists(String(source.workspaceId))).toBe(false);
    const child = await fileServerJourney(mode);
    expect(child.exit).toBe(0);
    expect(await fixtureWorkspaceExists(child.workspaceId)).toBe(false);
    checkedStartup++;
  },
);

test.each(["file", "a🙂file"])("checks stored bytes before package guides: %j", async (text) => {
  const receipt = { bytes: Buffer.byteLength(text), checksum: artifactChecksum(Buffer.from(text)) };
  await expect(savedArtifact(text, 1)).resolves.toMatchObject({
    receipt,
    stored: receipt,
    locked: false,
  });
  checkedArtifacts++;
});

test.each([
  { mode: "long", code: ArtifactStorageCode.Size },
  { mode: "checksum", code: ArtifactStorageCode.Checksum },
])("checks refused transfers before package guides: %j", async ({ mode, code }) => {
  const result = await rejectedArtifact(mode);
  expect(result.error).toHaveProperty("code", code);
  expect(result.locked).toBe(false);
  checkedArtifacts++;
});

test.each([false, true])("checks an opened folder before package guides: %s", async (replace) => {
  const result = await anchoredArtifactDirectory(replace);
  expect(result.saved.byteLength).toBe(0);
  expect(result.outside).toEqual(Buffer.from("private"));
  checkedRoots++;
});

test.each(["link", "parent"])("checks refused folders before package guides: %s", async (mode) => {
  const result = await rejectedArtifactDirectory(mode);
  expect(result.error).toHaveProperty("code", ArtifactStorageCode.InvalidRoot);
  expect(result.privateBytes).toEqual(Buffer.from("private"));
  checkedRoots++;
});

test.each([false, true])(
  "checks opaque object writes before package guides: %s",
  async (replace) => {
    const result = await savedArtifactObject(replace);
    expect(result.inspected.bytes).toBe(12);
    expect(result.mode).toBe(0o600);
    expect(result.writable).toBe(false);
    expect(result.outside).toEqual([]);
    checkedObjects++;
  },
);

test.each(["symlink", "hard-link"])(
  "checks refused object reads before package guides: %s",
  async (mode) => {
    const result = await refusedArtifactObject(mode, false);
    expect(result.error).toHaveProperty("code", ArtifactStorageCode.InvalidObject);
    expect(result.privateBytes).toEqual(Buffer.from("private"));
    checkedObjects++;
  },
);

test.each(["siblings", "prefix"])(
  "checks separate roots before package guides: %s",
  async (mode) => {
    expect(await artifactRootPair(mode)).toEqual({
      error: null,
      stable: true,
      leftOpen: true,
      rightOpen: true,
    });
    checkedSeparation++;
  },
);

test.each(["nested", "parent"])(
  "checks root overlap refusal before package guides: %s",
  async (mode) => {
    const result = await artifactRootPair(mode);
    expect(result.error).toHaveProperty("code", ArtifactStorageCode.InvalidRoot);
    expect(result.leftOpen).toBe(true);
    expect(result.rightOpen).toBe(true);
    checkedSeparation++;
  },
);

test.each(["user", "project"])(
  "checks retained artifact index facts before guides: %s",
  async (scope) => {
    await expect(artifactIndexJourney(scope, true)).resolves.toMatchObject({
      root: true,
      record: true,
      revision: true,
      privateLocation: false,
      privateObject: false,
    });
    checkedIndex++;
  },
);

test.each([
  { scope: "user", mode: "peer", operation: "read" },
  { scope: "project", mode: "removed", operation: "revision" },
])(
  "checks denied artifact index reads before guides: $scope $mode",
  async ({ scope, mode, operation }) => {
    await expect(refusedArtifactIndex(scope, mode, operation)).resolves.toEqual({
      invisible: true,
      error: ErrorCode.missing,
    });
    checkedIndex++;
  },
);

test.each(["user", "project"])("checks root registration before guides: %s", async (scope) => {
  await expect(artifactRegistrationJourney(scope, true)).resolves.toMatchObject({
    same: true,
    roots: 1,
    active: true,
    scope,
    privateLocation: false,
    retained: "retained",
  });
  checkedRegistration++;
});
test.each(["reader", "missing-project"])(
  "checks refused root approval before guides: %s",
  async (mode) => {
    await expect(artifactRegistrationAuthority(mode)).resolves.toHaveProperty(
      "code",
      ErrorCode.denied,
    );
    checkedRegistration++;
  },
);
test.each(["siblings", "prefix"])("checks separate bind mounts before guides: %s", async (mode) => {
  await expect(mountedArtifactRoots(mode)).resolves.toBe("separate");
  checkedMounts++;
});
test.each(["nested", "reverse"])(
  "checks overlapping bind mounts before guides: %s",
  async (mode) => {
    await expect(mountedArtifactRoots(mode)).resolves.toBe(ArtifactStorageCode.InvalidRoot);
    checkedMounts++;
  },
);

test.each([
  { transport: "api", scope: "user" },
  { transport: "mcp", scope: "project" },
])("checks root service before guides: $transport $scope", async ({ transport, scope }) => {
  expect(await artifactRootService(transport, scope)).toMatchObject({
    same: true,
    active: true,
    scope,
    privateLocation: false,
  });
  checkedService++;
});
test.each([
  { transport: "sdk", mode: "reader", code: ErrorCode.denied },
  { transport: "api", mode: "linked", code: ErrorCode.invalid },
])(
  "checks refused root service before guides: $transport $mode",
  async ({ transport, mode, code }) => {
    expect(await refusedRootService(transport, mode)).toEqual({
      refused: true,
      code,
      privateLocation: false,
    });
    checkedService++;
  },
);
test.each([
  { transport: "mcp", scope: "user" },
  { transport: "sdk", scope: "project" },
])("checks metadata service before guides: $transport $scope", async ({ transport, scope }) => {
  expect(await artifactMetadataService(transport, scope)).toMatchObject({
    read: true,
    checksum: true,
    bytes: 4,
    privateLocation: false,
    privateObject: false,
  });
  checkedService++;
});
test.each([
  { transport: "api", scope: "user", mode: "peer" },
  { transport: "mcp", scope: "project", mode: "removed" },
])(
  "checks denied metadata service before guides: $transport $scope",
  async ({ transport, scope, mode }) => {
    expect(await refusedArtifactService(transport, scope, mode)).toEqual({
      codes: [ErrorCode.missing, ErrorCode.missing, ErrorCode.missing],
      roots: 0,
      files: 0,
      privateLocation: false,
    });
    checkedService++;
  },
);

test.each([
  { narrow: false, scope: "user" },
  { narrow: true, scope: "project" },
])(
  "checks browser artifact approval before guides: $scope",
  async ({ narrow, scope }) => {
    expect(await artifactRootDashboard(narrow, scope, "ready")).toMatchObject({
      status: 303,
      scope,
      privateLocation: false,
      overflow: false,
      errors: [],
    });
    checkedBrowser++;
  },
  15000,
);
test.each([
  { narrow: false, mode: "reader", status: 403 },
  { narrow: true, mode: "linked", status: 400 },
])(
  "checks refused browser artifact approval before guides: $mode",
  async ({ narrow, mode, status }) => {
    expect(await artifactRootDashboard(narrow, "user", mode)).toMatchObject({
      status,
      rootId: null,
      privateLocation: false,
      overflow: false,
      errors: [],
    });
    checkedBrowser++;
  },
  15000,
);
test.each([
  { narrow: true, scope: "user" },
  { narrow: false, scope: "project" },
])(
  "checks browser artifact facts before guides: $scope",
  async ({ narrow, scope }) => {
    expect(await artifactMetadataDashboard(narrow, scope)).toMatchObject({
      selected: true,
      checksum: true,
      privateLocation: false,
      privateObject: false,
      overflow: false,
      errors: [],
    });
    checkedBrowser++;
  },
  15000,
);

test.each(packageGuideCases)(
  "generates the checked guide for $name",
  async ({ slug, directory, name }) => {
    expect(checkedCleanup).toBe(2);
    expect(checkedStartup).toBe(2);
    expect(checkedArtifacts).toBe(4);
    expect(checkedRoots).toBe(4);
    expect(checkedObjects).toBe(4);
    expect(checkedSeparation).toBe(4);
    expect(checkedIndex).toBe(4);
    expect(checkedRegistration).toBe(4);
    expect(checkedMounts).toBe(4);
    expect(checkedService).toBe(8);
    expect(checkedBrowser).toBe(6);
    expect(observed.command.exit).toBe(0);
    expect(observed.command.status).toBe(200);
    expect(observed.same).toBe(true);
    expect(observed.parallel).toEqual([observed.recordId, observed.recordId]);
    expect(observed.title).toBe("Package guide skill");
    expect(observed.dashboard).toBe(200);
    expect(observed.openapi).toBe(200);
    expect(observed.telemetry.length).toBeGreaterThan(0);
    const guide = await writePackageGuide(slug, directory);
    expect(guide.generated).toStartWith(`# ${name}\n`);
    expect(guide.generated).not.toContain("{{results}}");
    expect(guide.status).toBe(200);
    expect(guide.page).toContain(name);
    expect(guide.page).toContain("The SDK created a skill.");
    expect(guide.page).not.toContain("This guide is not ready.");
  },
);
