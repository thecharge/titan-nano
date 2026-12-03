import { FlatTestRule, TestLayout } from "./test-structure.ts";

export const OfflineTest = {
  Platform: "linux",
  Runtime: "podman",
  Containerfile: "testing/container/Containerfile",
  BuildContext: "testing/container",
  ImagePrefix: "localhost/titan/offline-tests:",
  ImageDigestLength: 20,
  DependencyCache: "node_modules/.bun",
  Coverage: "coverage",
  Workspace: "/workspace",
  BoundaryEnvironment: "--env=TITAN_TEST_BOUNDARY=podman",
  Driver: "tooling/scripts/inside-offline.ts",
  Shards: 8,
  FastVariable: "TITAN_TEST_FAST",
  FastValue: "1",
  FastOption: "--env=TITAN_TEST_FAST=1",
  ShardCoverage: "coverage/shard-",
  CoverageDirectoryOption: "--coverage-dir=",
  LcovFile: "lcov.info",
} as const;

export const OfflineRunArguments = [
  "run",
  "--rm",
  "--label=dev.titan.test=true",
  "--init",
  "--pull=never",
  "--network=none",
  "--userns=keep-id",
  "--http-proxy=false",
  "--read-only",
  "--cap-drop=ALL",
  "--security-opt=no-new-privileges",
  "--pids-limit=4096",
  "--memory=4g",
  "--cpus=2",
  "--tmpfs=/tmp:rw,exec,nosuid,nodev,size=1g,mode=1777",
] as const;

export const OfflineTestRoots = TestLayout.TierDirectories.map((directory) => `./${directory}`);

export const PodmanArgument = {
  ImageExists: ["image", "exists"],
  Build: ["build", "--pull=never", "--file"],
  Tag: "--tag",
  Volume: "--volume",
  WorkDirectory: "--workdir=",
  ReadOnly: ":ro",
  ReadWrite: ":rw",
} as const;

export const OfflineSelectionLimit = {
  Arguments: 256,
  PathCharacters: 4096,
  Files: FlatTestRule.MaximumFiles,
  Entries: 4096,
  Pattern: "testing/**/*",
} as const;

export const OfflinePostgres = {
  Directory: "/tmp/titan-postgres-",
  Data: "data",
  Socket: "socket",
  Host: "127.0.0.1",
  Port: "15432",
  User: "titan_test",
  Url: "postgres://titan_test@127.0.0.1:15432/postgres",
  Init: "initdb",
  Server: "postgres",
  Probe: "pg_isready",
  DataFlag: "-D",
  UserFlag: "-U",
  HostFlag: "-h",
  PortFlag: "-p",
  SocketFlag: "-k",
  InitializationSeconds: 30,
  ReadinessAttempts: 100,
  ProbeDelayMilliseconds: 50,
  CommandMilliseconds: 1000,
  CloseMilliseconds: 5000,
  InitArguments: [
    "--auth-local=trust",
    "--auth-host=trust",
    "--no-locale",
    "--encoding=UTF8",
    "--no-sync",
  ],
  ServerArguments: [
    "-c",
    "max_connections=128",
    "-c",
    "shared_buffers=32MB",
    "-c",
    "unix_socket_permissions=0700",
  ],
} as const;
