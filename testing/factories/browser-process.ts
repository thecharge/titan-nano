import { readResponseBytes } from "@titan/streams";
import type * as accessibility from "./accessibility.ts";
import type * as artifacts from "./artifact-browser.ts";
import type * as accounts from "./auth-browser.ts";
import type * as authoring from "./authoring-browser.ts";
import type * as components from "./component-browser.ts";
import type * as catalog from "./dashboard.ts";
import type * as about from "./dashboard-about.ts";
import type * as interactions from "./dashboard-interactions.ts";
import type * as performance from "./dashboard-performance.ts";
import type * as rich from "./dashboard-rich.ts";
import type * as settings from "./dashboard-settings.ts";
import { workspaceRoot } from "./paths.ts";
import type * as people from "./people-browser.ts";
import type * as privacy from "./privacy-browser.ts";
import type * as projects from "./project-browser.ts";
import type * as runs from "./run-browser.ts";
import type * as support from "./support-browser.ts";

async function runBrowser<T>(name: string, base: URL, args: readonly unknown[]): Promise<T> {
  const child = Bun.spawn(
    [
      "node",
      "--experimental-transform-types",
      "testing/fixtures/dashboard-browser.ts",
      name,
      base.href,
      JSON.stringify(args),
    ],
    {
      cwd: workspaceRoot,
      stdout: "pipe",
      stderr: "inherit",
      timeout: 15000,
    },
  );
  try {
    const output = await readResponseBytes(new Response(child.stdout), 4194304);
    if ((await child.exited) !== 0 || child.signalCode)
      throw new Error("The browser fixture process failed.");
    return JSON.parse(new TextDecoder().decode(output));
  } finally {
    child.kill();
    await child.exited;
  }
}
export function artifactRootBrowser(
  base: URL,
  narrow: boolean,
  directory: string,
  projectId: string | null,
  refused: boolean,
) {
  return runBrowser<Awaited<ReturnType<typeof artifacts.artifactRootBrowser>>>(
    "artifact-root",
    base,
    [narrow, directory, projectId, refused],
  );
}
export function artifactMetadataBrowser(
  base: URL,
  narrow: boolean,
  id: string,
  rootId: string,
  projectId: string | null,
) {
  return runBrowser<Awaited<ReturnType<typeof artifacts.artifactMetadataBrowser>>>(
    "artifact-metadata",
    base,
    [narrow, id, rootId, projectId],
  );
}
export function projectsBrowser(base: URL, narrow: boolean, memberId: string) {
  return runBrowser<Awaited<ReturnType<typeof projects.projectsBrowser>>>("projects", base, [
    narrow,
    memberId,
  ]);
}
export function dashboardJourney(base: URL, kind: string, narrow: boolean) {
  return runBrowser<Awaited<ReturnType<typeof catalog.dashboardJourney>>>("journey", base, [
    kind,
    narrow,
  ]);
}
export function staleDashboardFixture(base: URL, title: string) {
  return runBrowser<Awaited<ReturnType<typeof catalog.staleDashboardFixture>>>("stale", base, [
    title,
  ]);
}
export function dashboardPagingFixture(base: URL, title: string) {
  return runBrowser<Awaited<ReturnType<typeof catalog.dashboardPagingFixture>>>("paging", base, [
    title,
  ]);
}
export function dashboardEscapingFixture(base: URL, title: string) {
  return runBrowser<Awaited<ReturnType<typeof catalog.dashboardEscapingFixture>>>(
    "escaping",
    base,
    [title],
  );
}
export function richDashboardJourney(base: URL, kind: string) {
  return runBrowser<Awaited<ReturnType<typeof rich.richDashboardJourney>>>("rich", base, [kind]);
}
export function documentationBrowser(base: URL, narrow: boolean, guide?: string) {
  return runBrowser<Awaited<ReturnType<typeof rich.documentationBrowser>>>("docs", base, [
    narrow,
    guide,
  ]);
}
export function invalidWorkflowBrowser(base: URL, mode: string) {
  return runBrowser<Awaited<ReturnType<typeof rich.invalidWorkflowBrowser>>>("invalid", base, [
    mode,
  ]);
}

export function aboutBrowser(base: URL, narrow: boolean, installed = false) {
  return runBrowser<Awaited<ReturnType<typeof about.aboutBrowser>>>("about", base, [
    narrow,
    installed,
  ]);
}
export function settingsBrowser(base: URL, narrow: boolean) {
  return runBrowser<Awaited<ReturnType<typeof settings.settingsBrowser>>>("settings", base, [
    narrow,
  ]);
}
export function rejectedSettingsForm(base: URL, mode: string) {
  return runBrowser<Awaited<ReturnType<typeof settings.rejectedSettingsForm>>>(
    "settings-denied",
    base,
    [mode],
  );
}

export function authoringInteraction(base: URL, mode: string) {
  return runBrowser<Awaited<ReturnType<typeof interactions.authoringInteraction>>>(
    "authoring",
    base,
    [mode],
  );
}
export function pickerInteraction(base: URL, mode: string) {
  return runBrowser<Awaited<ReturnType<typeof interactions.pickerInteraction>>>("picker", base, [
    mode,
  ]);
}
export function liveInteraction(base: URL, mode: string) {
  return runBrowser<Awaited<ReturnType<typeof interactions.liveInteraction>>>("live", base, [mode]);
}

export function interactionGuideBrowser(base: URL) {
  return runBrowser<Awaited<ReturnType<typeof rich.documentationBrowser>>>(
    "interaction-guide",
    base,
    [],
  );
}

export function accessibilityAudit(
  base: URL,
  view: string,
  dark: boolean,
  width: number,
  ownerId: string,
) {
  return runBrowser<Awaited<ReturnType<typeof accessibility.accessibilityAudit>>>(
    "accessibility",
    base,
    [view, dark, width, ownerId],
  );
}

export function projectReadmeBrowser(base: URL, narrow: boolean) {
  return runBrowser<Awaited<ReturnType<typeof rich.documentationBrowser>>>("project-readme", base, [
    narrow,
  ]);
}

export function dashboardPerformance(base: URL, kind: string, oversized: boolean, width: number) {
  return runBrowser<Awaited<ReturnType<typeof performance.dashboardPerformance>>>(
    "performance",
    base,
    [kind, oversized, width],
  );
}

export function performanceGuideBrowser(base: URL) {
  return runBrowser<Awaited<ReturnType<typeof rich.documentationBrowser>>>(
    "performance-guide",
    base,
    [],
  );
}

export function serviceControlsBrowser(base: URL) {
  return runBrowser<Awaited<ReturnType<typeof rich.documentationBrowser>>>(
    "service-controls",
    base,
    [],
  );
}

export function privacyBrowser(base: URL, mode: string) {
  return runBrowser<Awaited<ReturnType<typeof privacy.privacyBrowser>>>("privacy", base, [mode]);
}

export function writerBrowser(base: URL, id: string, mode: string) {
  return runBrowser<Awaited<ReturnType<typeof privacy.writerBrowser>>>("writer", base, [id, mode]);
}

export function workflowRunBrowser(base: URL, width: number) {
  return runBrowser<Awaited<ReturnType<typeof runs.runBrowser>>>("runs", base, [width]);
}

export function supportBrowser(base: URL, width: number) {
  return runBrowser<Awaited<ReturnType<typeof support.supportBrowser>>>("support", base, [width]);
}

export function componentBrowser(base: URL, type: string, width: number) {
  return runBrowser<Awaited<ReturnType<typeof components.componentBrowser>>>("component", base, [
    type,
    width,
  ]);
}
export function authoringBrowser(base: URL, kind: string, width: number) {
  return runBrowser<Awaited<ReturnType<typeof authoring.authoringBrowser>>>(
    "native-authoring",
    base,
    [kind, width],
  );
}

export function peopleBrowser(base: URL, narrow: boolean) {
  return runBrowser<Awaited<ReturnType<typeof people.peopleBrowser>>>("people", base, [narrow]);
}

export function accountBrowser(base: URL, width: number, policy: string, token: string) {
  return runBrowser<Awaited<ReturnType<typeof accounts.accountBrowser>>>("accounts", base, [
    width,
    policy,
    token,
  ]);
}
