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

{{results}}
