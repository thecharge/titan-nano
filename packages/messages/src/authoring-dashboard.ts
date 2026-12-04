import { Authoring } from "@titan/constants";
import { AuthoringMessages } from "./authoring.ts";
import { escapeDashboard } from "./html.ts";
import { dashboardMarkdown, highlightDashboard } from "./markdown.ts";

export function dashboardTemplateForm(serialized: string): string {
  const record = JSON.parse(serialized);
  return `<section class="panel" aria-label="Render template"><h2>${AuthoringMessages.renderTitle}</h2><p>${AuthoringMessages.templateNotice}</p><form method="post" action="/dashboard/${Authoring.render}"><input type="hidden" name="id" value="${escapeDashboard(record.id)}"><input type="hidden" name="revision" value="${record.revision}">${record.content.fields.map((field: Record<string, string>) => `<label>${escapeDashboard(field.key ?? "")}<${field.type === Authoring.boolean ? "select" : "input"} name="field.${escapeDashboard(field.key ?? "")}" aria-label="${escapeDashboard(field.key ?? "")}"${field.type === Authoring.boolean ? `><option value="">Choose a value</option><option value="true">true</option><option value="false">false</option></select>` : ` type="${field.type === Authoring.number ? "number" : "text"}"${field.type === Authoring.number ? ' step="any"' : ""} maxlength="${Authoring.maximumValue}">`}</label>`).join("")}<button type="submit">${AuthoringMessages.renderButton}</button></form></section>`;
}

export function dashboardTemplateResult(serialized: string): string {
  const result = JSON.parse(serialized);
  return `<section class="panel article" aria-label="Rendered output"><h2>${AuthoringMessages.result}</h2><p role="status">${escapeDashboard(result.status)}</p>${["missing", "unknown", "invalid"].map((name) => (result[name].length ? `<p>${escapeDashboard(name)}: ${escapeDashboard(result[name].join(", "))}</p>` : "")).join("")}${result.status === Authoring.ready ? `${result.format === Authoring.markdown || result.format === Authoring.jira ? dashboardMarkdown(result.text, 2) : ""}<pre tabindex="0"><code>${highlightDashboard(result.text, "text")}</code></pre>` : ""}<a href="/dashboard?kind=template&amp;id=${escapeDashboard(result.id)}">${AuthoringMessages.back}</a></section>`;
}
