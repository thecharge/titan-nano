# Connect GitHub, GitLab, Jira, Slack, and custom extensions

Titan ships separate provider adapter packages and an extension kit out of the box while keeping Titan core provider-agnostic.

## Included packages

- `@titan/adapter-github`: GitHub App webhooks, issue mapping, authorized review comments, token expiry, and revocation without GitHub Actions.
- `@titan/adapter-gitlab`: Hosted and self-managed GitLab version declarations, instance isolation, merge request notes, and token rotation.
- `@titan/adapter-jira`: Jira Cloud OAuth renewal, issue events, guarded transitions, and conflict refusal.
- `@titan/adapter-slack`: Local Socket Mode and hosted HTTP signed callbacks, actor mapping, replay checks, and rate limits.
- `@titan/extension-kit`: Declarative and isolated-plugin starters, loopback guards, and local conformance verification.

## Out-of-the-box dashboard blueprints

Open **Adapters** in the dashboard to add pre-configured GitHub, GitLab, Jira, or Slack components to your catalog with one click. Adapt the endpoint, settings, and routes in **Components**, then wire them into any workflow or automation.

## Test results

Producer: `provider-adapters`.

Verified @titan/adapter-github, @titan/adapter-gitlab, @titan/adapter-jira, @titan/adapter-slack, and @titan/extension-kit against isolated local mock servers. Verified one-click dashboard provisioning of adaptable GitHub, GitLab, Jira, and Slack components without core provider coupling.

Runtime: Bun 1.4.5.

Input SHA-256: `cf48b98106b5dda8ef78874d8cf6e29650c1796e5809e63d68b39890d50008e5`.

This output remains staged. The complete documentation gate has not passed.
