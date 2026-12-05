import { AuthOperations } from "./auth.ts";
import { Authoring } from "./authoring.ts";
import { PeopleOperations } from "./people.ts";
import { Support } from "./support.ts";
export const McpClient = {
  codex: "codex",
  claude: "claude",
  antigravity: "antigravity",
  opencode: "opencode",
} as const;
export const McpReadOnlyOperations: ReadonlySet<string> = new Set([
  AuthOperations.read,
  AuthOperations.history,
  PeopleOperations.me,
  PeopleOperations.read,
  PeopleOperations.list,
  PeopleOperations.history,
  PeopleOperations.events,
  Authoring.render,
  Support.operation,
  "runs.events",
  "runs.read",
  "runs.list",
  "about",
  "capabilities.list",
  "catalog.get",
  "catalog.list",
  "catalog.search",
  "skills.list",
  "skills.read",
  "events.read",
  "telemetry.read",
  "settings.read",
  "settings.preview",
  "settings.history",
]);
export const McpClientSettings = {
  command: "client-config",
  http: "http",
  remote: "remote",
  jsonIndent: 2,
  fixtureCredential: "titan-local-model-fixture-only",
  enabled: "1",
} as const;
