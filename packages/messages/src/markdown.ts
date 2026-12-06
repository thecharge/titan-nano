import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import json from "highlight.js/lib/languages/json";
import powershell from "highlight.js/lib/languages/powershell";
import python from "highlight.js/lib/languages/python";
import rust from "highlight.js/lib/languages/rust";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import type { Nodes } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { mdxFromMarkdown } from "mdast-util-mdx";
import { mdxjs } from "micromark-extension-mdxjs";
import { AuthoringMessages } from "./authoring.ts";
import { componentPreview } from "./components.ts";
import { escapeDashboard } from "./html.ts";

let cachedHighlighter: typeof hljs | undefined;

function dashboardHighlighter() {
  if (cachedHighlighter) return cachedHighlighter;
  const instance = hljs.newInstance();
  for (const [name, grammar] of Object.entries({
    json,
    bash,
    typescript,
    python,
    sql,
    rust,
    powershell,
    c,
    cpp,
  }))
    instance.registerLanguage(name, grammar);
  cachedHighlighter = instance;
  return instance;
}

export function highlightDashboard(value: string, language: string): string {
  const highlighter = dashboardHighlighter();
  const aliases: Record<string, string> = {
    sh: "bash",
    shell: "bash",
    curl: "bash",
    ts: "typescript",
    javascript: "typescript",
    js: "typescript",
    mjs: "typescript",
    ps1: "powershell",
    py: "python",
    rs: "rust",
    "c++": "cpp",
  };
  const name = aliases[language] ?? language;
  if (!highlighter.getLanguage(name)) return escapeDashboard(value);
  return highlighter.highlight(value, { language: name, ignoreIllegals: true }).value;
}

export function dashboardMarkdown(source: string, headingOffset = 0): string {
  const tree = parseDashboardMarkdown(source);
  return tree.children.map((node) => markdownNode(node, 0, headingOffset)).join("");
}
function parseDashboardMarkdown(source: string) {
  const text = source.slice(0, 65536);
  try {
    return fromMarkdown(text, { extensions: [mdxjs()], mdastExtensions: [mdxFromMarkdown()] });
  } catch {
    return fromMarkdown(text);
  }
}
function markdownNode(node: Nodes, depth: number, headingOffset: number): string {
  if (depth > 24) return "";
  const children =
    "children" in node
      ? node.children.map((child) => markdownNode(child, depth + 1, headingOffset)).join("")
      : "";
  const special = markdownSpecial(node, children);
  if (special !== null) return special;
  if (node.type === "heading")
    return `<h${Math.min(6, node.depth + headingOffset)}>${children}</h${Math.min(6, node.depth + headingOffset)}>`;
  if (node.type === "link")
    return safeLink(node.url)
      ? `<a href="${escapeDashboard(node.url)}" rel="noopener noreferrer">${children}</a>`
      : children;
  if (node.type === "image")
    return /^\/dashboard-images\/[a-z0-9-]+\.png$/.test(node.url)
      ? `<figure><img src="${escapeDashboard(node.url)}" alt="${escapeDashboard(node.alt ?? "Dashboard screenshot")}" loading="eager"><figcaption>${escapeDashboard(node.alt ?? "")}</figcaption></figure>`
      : escapeDashboard(node.alt ?? "");
  if (node.type === "list") return node.ordered ? `<ol>${children}</ol>` : `<ul>${children}</ul>`;
  const tags: Record<string, string> = {
    paragraph: "p",
    emphasis: "em",
    strong: "strong",
    blockquote: "blockquote",
    listItem: "li",
  };
  const tag = tags[node.type];
  if (tag) return `<${tag}>${children}</${tag}>`;
  if (node.type === "thematicBreak") return "<hr>";
  if (node.type === "break") return "<br>";
  return children;
}
function markdownSpecial(node: Nodes, children: string): string | null {
  if (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement")
    return ["Note", "Callout"].includes(node.name ?? "")
      ? `<aside class="notice" role="note">${children}</aside>`
      : `<code>${escapeDashboard(`<${node.name ?? ""}>`)}</code>${children}`;
  if (
    node.type === "mdxFlowExpression" ||
    node.type === "mdxTextExpression" ||
    node.type === "mdxjsEsm"
  )
    return `<code>${escapeDashboard(node.value)}</code>`;
  if (node.type === "text" || node.type === "html") return escapeDashboard(node.value);
  if (node.type === "code") return markdownCode(node.value, node.lang ?? "text");
  if (node.type === "inlineCode") return `<code>${escapeDashboard(node.value)}</code>`;
  return null;
}
function safeLink(url: string): boolean {
  return /^(https?:\/\/|\/dashboard(?:[?/#]|$)|#)/i.test(url);
}
function markdownCode(value: string, language: string): string {
  if (language === "mermaid")
    return `<div class="mermaid" tabindex="0" role="img" aria-label="Diagram">${escapeDashboard(value)}</div><details class="source"><summary>Diagram source</summary><pre tabindex="0"><code>${escapeDashboard(value)}</code></pre></details>`;
  return `<pre tabindex="0" data-language="${escapeDashboard(language)}"><code class="language-${escapeDashboard(language)}">${highlightDashboard(value, language)}</code></pre>`;
}
export function dashboardPreview(input: string): string {
  const content = JSON.parse(input);
  if (content.kind === "component")
    return componentPreview(
      content.title,
      content.connection.type,
      content.instructions,
      JSON.stringify(content.routes, null, 2),
    );
  if (content.kind === "workflow") return workflowPreview(content.title, content.steps);
  if (content.kind === "script")
    return `<article class="article" aria-label="Script preview"><h3>${escapeDashboard(content.title)}</h3><p>${AuthoringMessages.scriptNotice}</p>${dashboardMarkdown(content.instructions, 3)}${markdownCode(content.code, content.language)}</article>`;
  if (content.kind === "template")
    return `<article class="article" aria-label="Template preview"><h3>${escapeDashboard(content.title)}</h3><p>${AuthoringMessages.templateNotice}</p>${dashboardMarkdown(content.body, 3)}</article>`;
  const text = content.instructions ?? content.objective ?? content.claim ?? "";
  return `<article class="article" aria-label="Content preview"><h3>${escapeDashboard(content.title)}</h3>${dashboardMarkdown(text, 3)}${content.kind === "knowledge" ? `<p class="tag">${content.scope === "user" ? "Private" : "Project"} / Not checked</p><p>Source links: ${content.sources.length}. Titan has not checked this note yet.</p>` : ""}</article>`;
}
function workflowNode(step: Record<string, unknown>, index: number): string {
  const key = String(step.key).replace(/[^a-zA-Z0-9_-]/g, "_");
  const kind = String(step.stepKind ?? "harness");
  const route = step.route ? ` / ${String(step.route).replace(/[^a-zA-Z0-9_.:/-]/g, "_")}` : "";
  if (kind === "component") return `n${index}(["API/MCP: ${key}${route}"])`;
  if (kind === "script") return `n${index}[["Script: ${key}"]]`;
  if (kind === "template") return `n${index}[/"Template: ${key}"/]`;
  return `n${index}["Skill: ${key}"]`;
}

function workflowPreview(title: string, steps: readonly Record<string, unknown>[]): string {
  const nodes = steps.map((step, index) => workflowNode(step, index));
  const edges = steps.flatMap((step, index) =>
    (Array.isArray(step.after) ? step.after : []).map(
      (key) => `n${steps.findIndex((entry) => entry.key === key)} --> n${index}`,
    ),
  );
  const source = ["flowchart LR", ...nodes, ...edges].join("\n");
  return `<article class="article" aria-label="Workflow preview"><h3>${escapeDashboard(title)}</h3><p>Workflows chain API and external MCP components, scripts, templates, and harness skills in dependency order. Start a run in Workflow runs to execute automated steps and coordinate harness tasks.</p>${steps.length ? markdownCode(source, "mermaid") : "<p>No steps yet. Choose a saved skill, component, script, or template for each step.</p>"}<ol>${steps.map((step) => `<li><strong>${escapeDashboard(String(step.key))}</strong>${workflowStepSummary(step)}</li>`).join("")}</ol></article>`;
}

function workflowStepSummary(step: Record<string, unknown>): string {
  const skill = step.skill as Record<string, unknown>;
  const persona = step.persona as Record<string, unknown> | null;
  const kind = String(step.stepKind ?? "harness");
  const component = step.component as Record<string, unknown> | null | undefined;
  const script = step.script as Record<string, unknown> | null | undefined;
  const template = step.template as Record<string, unknown> | null | undefined;
  const mapping = step.inputMapping as Record<string, string> | undefined;
  const binding = component
    ? `<dt>Component</dt><dd class="meta">${escapeDashboard(String(component.id))} / v${escapeDashboard(String(component.revision))}${step.route ? ` / route ${escapeDashboard(String(step.route))}` : ""}</dd>`
    : script
      ? `<dt>Script</dt><dd class="meta">${escapeDashboard(String(script.id))} / v${escapeDashboard(String(script.revision))}</dd>`
      : template
        ? `<dt>Template</dt><dd class="meta">${escapeDashboard(String(template.id))} / v${escapeDashboard(String(template.revision))}</dd>`
        : "";
  const mappingText =
    mapping && Object.keys(mapping).length
      ? `<dt>Input mapping</dt><dd class="meta">${escapeDashboard(JSON.stringify(mapping))}</dd>`
      : "";
  return `<dl><dt>Step kind</dt><dd><span class="tag">${escapeDashboard(kind)}</span></dd>${binding}<dt>Skill</dt><dd class="meta">${escapeDashboard(String(skill.id))} / version ${escapeDashboard(String(skill.revision))}</dd><dt>Persona</dt><dd class="meta">${persona ? `${escapeDashboard(String(persona.id))} / version ${escapeDashboard(String(persona.revision))}` : "Not assigned"}</dd>${mappingText}<dt>After</dt><dd>${escapeDashboard(Array.isArray(step.after) && step.after.length ? step.after.join(", ") : "Start step")}</dd></dl>`;
}
