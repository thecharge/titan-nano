import { accessibilityAudit } from "../factories/accessibility.ts";
import { artifactMetadataBrowser, artifactRootBrowser } from "../factories/artifact-browser.ts";
import { accountBrowser } from "../factories/auth-browser.ts";
import { authoringBrowser } from "../factories/authoring-browser.ts";
import { componentBrowser } from "../factories/component-browser.ts";
import {
  dashboardEscapingFixture,
  dashboardJourney,
  dashboardPagingFixture,
  staleDashboardFixture,
} from "../factories/dashboard.ts";
import { aboutBrowser } from "../factories/dashboard-about.ts";
import {
  authoringInteraction,
  liveInteraction,
  pickerInteraction,
} from "../factories/dashboard-interactions.ts";
import { dashboardPerformance } from "../factories/dashboard-performance.ts";
import {
  documentationBrowser,
  invalidWorkflowBrowser,
  richDashboardJourney,
} from "../factories/dashboard-rich.ts";
import { rejectedSettingsForm, settingsBrowser } from "../factories/dashboard-settings.ts";
import { peopleBrowser } from "../factories/people-browser.ts";
import { privacyBrowser, writerBrowser } from "../factories/privacy-browser.ts";
import { projectsBrowser } from "../factories/project-browser.ts";
import { runBrowser } from "../factories/run-browser.ts";
import { supportBrowser } from "../factories/support-browser.ts";

const actions = {
  "artifact-root": (base: URL, args: unknown[]) =>
    artifactRootBrowser(
      base,
      Boolean(args[0]),
      String(args[1]),
      args[2] === null ? null : String(args[2]),
      Boolean(args[3]),
    ),
  "artifact-metadata": (base: URL, args: unknown[]) =>
    artifactMetadataBrowser(
      base,
      Boolean(args[0]),
      String(args[1]),
      String(args[2]),
      args[3] === null ? null : String(args[3]),
    ),
  projects: (base: URL, args: unknown[]) =>
    projectsBrowser(base, Boolean(args[0]), String(args[1])),
  accounts: (base: URL, args: unknown[]) =>
    accountBrowser(base, Number(args[0]), String(args[1]), String(args[2])),
  people: (base: URL, args: unknown[]) => peopleBrowser(base, Boolean(args[0])),
  "native-authoring": (base: URL, args: unknown[]) =>
    authoringBrowser(base, String(args[0]), Number(args[1])),
  component: (base: URL, args: unknown[]) =>
    componentBrowser(base, String(args[0]), Number(args[1])),
  support: (base: URL, args: unknown[]) => supportBrowser(base, Number(args[0])),
  runs: (base: URL, args: unknown[]) => runBrowser(base, Number(args[0])),
  privacy: (base: URL, args: unknown[]) => privacyBrowser(base, String(args[0])),
  writer: (base: URL, args: unknown[]) => writerBrowser(base, String(args[0]), String(args[1])),
  "service-controls": (base: URL) =>
    documentationBrowser(base, false, "Feature switches and API versions"),
  "performance-guide": (base: URL) =>
    documentationBrowser(base, false, "Dashboard editing performance"),
  performance: (base: URL, args: unknown[]) =>
    dashboardPerformance(base, String(args[0]), Boolean(args[1]), Number(args[2])),
  "project-readme": (base: URL, args: unknown[]) =>
    documentationBrowser(base, Boolean(args[0]), "Project overview"),
  accessibility: (base: URL, args: unknown[]) =>
    accessibilityAudit(base, String(args[0]), Boolean(args[1]), Number(args[2]), String(args[3])),
  "interaction-guide": (base: URL) => documentationBrowser(base, false, "Editing and live changes"),
  authoring: (base: URL, args: unknown[]) => authoringInteraction(base, String(args[0])),
  picker: (base: URL, args: unknown[]) => pickerInteraction(base, String(args[0])),
  live: (base: URL, args: unknown[]) => liveInteraction(base, String(args[0])),
  settings: (base: URL, args: unknown[]) => settingsBrowser(base, Boolean(args[0])),
  "settings-denied": (base: URL, args: unknown[]) => rejectedSettingsForm(base, String(args[0])),
  about: (base: URL, args: unknown[]) => aboutBrowser(base, Boolean(args[0]), Boolean(args[1])),
  journey: (base: URL, args: unknown[]) =>
    dashboardJourney(base, String(args[0]), Boolean(args[1])),
  stale: (base: URL, args: unknown[]) => staleDashboardFixture(base, String(args[0])),
  paging: (base: URL, args: unknown[]) => dashboardPagingFixture(base, String(args[0])),
  escaping: (base: URL, args: unknown[]) => dashboardEscapingFixture(base, String(args[0])),
  rich: (base: URL, args: unknown[]) => richDashboardJourney(base, String(args[0])),
  docs: (base: URL, args: unknown[]) =>
    documentationBrowser(base, Boolean(args[0]), typeof args[1] === "string" ? args[1] : undefined),
  invalid: (base: URL, args: unknown[]) => invalidWorkflowBrowser(base, String(args[0])),
};
const action = Object.entries(actions).find(([name]) => name === process.argv[2])?.[1];
const base = new URL(process.argv[3] ?? "");
if (!action || base.hostname !== "127.0.0.1") throw new Error("Invalid browser fixture input.");
console.log(JSON.stringify(await action(base, JSON.parse(process.argv[4] ?? "[]"))));
