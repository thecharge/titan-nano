# Report a security problem

Do not post security details in a public issue. Never include passwords, tokens, private source files, or personal data.

Open the repository's [private reporting page](https://github.com/thecharge/titan-nano/security/advisories/new). GitHub shows this option only when the repository has private reporting enabled. Its availability has not been checked for this release. If the page is unavailable, ask the maintainer to arrange private contact. Give no security details in that request.

In the private report, give the Titan version, operating system, harness, and affected operation. Describe the impact and the shortest steps that show the problem. Remove unrelated private data. If a credential was exposed, revoke or rotate it with its provider. Do not copy it into the report.

The `support.prepare` MCP tool prepares bug reports and feature requests for review. It masks common sensitive values. It cannot find every secret. For security reports, it returns only the private reporting link. It sends no report text to GitHub. Review every field before you send any report.

## Current limits

The v2 review branch is unfinished. Its local server checks loopback requests and current workspace grants. These checks do not establish safe distributed access. Do not expose it on a public network.

Security fixes target the current main branch. Earlier tagged versions have no separate maintenance commitment. Read the current [delivery tasks](openspec/changes/pivot-to-shared-swarm-service-v2/tasks.md) for open requirements. A passing focused test does not establish full product safety.
