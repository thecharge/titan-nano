import { Support } from "@titan/constants";
import { escapeDashboard } from "./html.ts";
export const SupportMessages = {
  description:
    "Prepare a masked bug report or feature request for GitHub. Review the draft, then open its link to submit it yourself. Security reports use the private reporting page. Nothing is sent by this tool.",
  warning:
    "Common sensitive values were masked. This cannot find every secret. Review every field before opening GitHub or publishing. Titan sends no files, logs, settings, or report. The link opens a form; it does not create an issue.",
  security:
    "Use GitHub private vulnerability reporting. No report text is placed in this link. If private reporting is unavailable, follow SECURITY.md to arrange private contact. Never post vulnerability details in a public issue.",
  heading: "Report a problem or request a feature",
  prepare: "Prepare report",
  open: "Review on GitHub",
} as const;
export function supportBody(
  version: string,
  platform: string,
  harness: string,
  details: string,
): string {
  return `Titan version: ${version}\nPlatform: ${platform}\nHarness: ${harness}\n\n${details}`;
}
export function supportForm(): string {
  return `<section class="panel"><h2>${SupportMessages.heading}</h2><p>${SupportMessages.warning}</p><form method="post" action="/dashboard/${Support.operation}"><label>Report type<select name="kind"><option value="bug">Bug</option><option value="feature">Feature request</option><option value="security">Security concern</option></select></label><label>Title<input name="title" required maxlength="${Support.titleLimit}"></label><label>Details<textarea name="details" required maxlength="${Support.detailLimit}"></textarea></label><label>Operating system<select name="platform"><option value="macos">macOS</option><option value="windows">Windows</option><option value="linux">Linux</option><option value="other">Other</option></select></label><label>Harness<input name="harness" required maxlength="${Support.harnessLimit}"></label><button type="submit">${SupportMessages.prepare}</button></form></section>`;
}
export function supportPreview(title: string, body: string, url: string, warning: string): string {
  return `<section class="panel"><h2>${escapeDashboard(title)}</h2><p>${escapeDashboard(warning)}</p><pre>${escapeDashboard(body)}</pre><a href="${escapeDashboard(url)}" target="_blank" rel="noopener noreferrer">${SupportMessages.open}</a><p><a href="${Support.policyUrl}" target="_blank" rel="noopener noreferrer">Security policy</a></p></section>`;
}
