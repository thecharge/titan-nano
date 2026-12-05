export const DeliveryCheck = {
  package: "package",
  registry: "registry",
} as const;
export const DeliveryChecks = [DeliveryCheck.package, DeliveryCheck.registry] as const;
export const DeliverySettings = {
  test: "test",
  arguments: ["--coverage", "--coverage-reporter=lcov", "--coverage-dir=coverage"],
  coverage: ["run", "check:coverage"],
  documentation: ["run", "check:documentation-package"],
  release: ["run", "check:release"],
  database: "postgres://titan_test@127.0.0.1:65439/titan_test",
  databaseQuery: "SELECT 1 AS ready",
  chrome: "/usr/bin/google-chrome",
  node: "node",
  checkFiles: {
    package: [
      "testing/e2e/commands/build.test.ts",
      "testing/e2e/commands/package.test.ts",
      "testing/e2e/commands/installation.test.ts",
      "testing/e2e/commands/lifecycle.test.ts",
      "testing/e2e/server/installed-sdk.test.ts",
      "testing/e2e/server/native-clients.test.ts",
      "testing/e2e/server/dashboard.test.ts",
      "testing/e2e/server/dashboard-docs.test.ts",
      "testing/e2e/server/accessibility.test.ts",
      "testing/e2e/server/contracts.test.ts",
    ],
    registry: [
      "testing/e2e/server/installed-sdk.test.ts",
      "testing/e2e/commands/package.test.ts",
      "testing/e2e/commands/installation.test.ts",
    ],
  },
} as const;
