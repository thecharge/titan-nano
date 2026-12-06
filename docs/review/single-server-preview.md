# Create a server preview

Use Bun 1.4.5 from the repository root. Run `bun install --ignore-scripts` first. The host must have `tar` on its command path.

Run the complete test suite with `bun run test` before packaging. The suite needs the local test PostgreSQL database and browser tools. It generates every registered guide and checks the complete documentation package after coverage passes.

Run `bun run build`, then run `bun run pack:preview`. The command writes `dist/preview/titan-server-0.2.0-alpha.1.tgz`. The command takes no arguments. It does not publish the package. Missing or changed guides block packaging.

The archive contains the server bundle, its package record, and the license. The package is private. It has no install scripts or package dependencies. The command checks the file list and package record, then scans the file contents for secrets. It rejects links, extra files, and contents that exceed its limits. It removes the temporary folders that it creates.

Extract the preview into an empty folder that you own. Set the runtime configuration, then run `bun package/main.js check-config`. This command checks the configuration without connecting to PostgreSQL. Run `bun package/main.js serve` to start the server with a reachable PostgreSQL database.

This preview does not establish complete release acceptance. It does not include a database, knowledge files, backups, or local configuration. Hosted access, upgrades, and complete dashboard acceptance remain unfinished.

Run `bun test testing/e2e/commands/package.test.ts` to repeat the package scenarios. These scenarios use temporary folders and local commands. They do not start containers or contact external providers.

## Test results

Producer: `single-server-preview`.

The scenario built and packed the server, checked its file list, and ran its configuration command. The package passed its secret scan. The temporary source included a private fixture that was absent from the archive. The command result matched the expected result for the scenario configuration. No database, container, or external provider was used by this scenario.

Runtime: Bun 1.4.5.

Input SHA-256: `e344402caa3982fa87145fdc7b6e3238780ab15a8c91494adb40a639456ba1cd`.

This output remains staged. The complete documentation gate has not passed.
