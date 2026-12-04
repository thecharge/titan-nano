import { TestCleanupKind } from "@titan/constants";

export const cleanupLabelCases = [
  { labels: { "dev.titan.review.fixture": "postgres-v2" }, owned: true },
  { labels: { "dev.titan.review.fixture": "postgres-v2", fixture: "synthetic" }, owned: true },
  { labels: { "dev.titan.review.fixture": "production" }, owned: false },
  { labels: { "com.docker.compose.project": "titan-v2-compare-20261204" }, owned: false },
  { labels: { "dev.titan.test": "true" }, owned: false },
  { labels: null, owned: false },
];
export const validCleanupTargets = [
  { kind: TestCleanupKind.Image, id: "localhost/titan-v2/server:review" },
  { kind: TestCleanupKind.Cache, id: "coverage" },
  { kind: TestCleanupKind.Cache, id: "dist/server" },
];
export const invalidCleanupTargets = [
  { kind: TestCleanupKind.Cache, id: ".titan-delivery/proof-tools" },
  { kind: TestCleanupKind.Cache, id: "../knowledge" },
  { kind: TestCleanupKind.Image, id: "localhost/unrelated:latest" },
  { kind: TestCleanupKind.Container, id: "production" },
];
