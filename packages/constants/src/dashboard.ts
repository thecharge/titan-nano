import { ProjectSettings } from "./projects.ts";

export const DashboardSettings = {
  path: "/dashboard",
  root: "/",
  operationPrefix: "/dashboard/",
  kind: "kind",
  after: "after",
  search: "search",
  id: "id",
  view: "view",
  catalog: "catalog",
  telemetry: "telemetry",
  docs: "docs",
  docsHref: "/dashboard?view=docs",
  scriptPath: "/dashboard.js",
  acceptEncoding: "accept-encoding",
  contentEncoding: "content-encoding",
  gzip: "gzip",
  gzipPattern: /(?:^|,)\s*gzip\s*(?:;\s*q=(0(?:\.\d+)?|1(?:\.0+)?))?\s*(?=,|$)/i,
  vary: "vary",
  noSniff: "nosniff",
  contentOptions: "x-content-type-options",
  javascript: "text/javascript; charset=utf-8",
  imagePrefix: "/dashboard-images/",
  documentRoot: ".titan-delivery/documentation-stage",
  documentManifest: "documentation/producers.json",
  documentLimit: 262144,
  sha256: "sha256",
  hex: "hex",
  imageLimit: 4194304,
  receiptSuffix: ".receipt.json",
  png: "image/png",
  payload: "payload",
  html: "text/html; charset=utf-8",
  contentType: "content-type",
  form: "application/x-www-form-urlencoded",
  cache: "cache-control",
  noStore: "no-store",
  csp: "content-security-policy",
  policy:
    "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  stylePath: "/dashboard.css",
  css: "text/css; charset=utf-8",
  page: 20,
  indent: 2,
  redirect: 303,
  separator: ";",
  baseOrigin: "http://localhost",
  telemetryHref: "/dashboard?view=telemetry",
  location: "location",
  signal: ["trace", "metric", "log"],
  telemetryRead: `SELECT sequence::text AS sequence, signal, payload, created_at::text AS time
    FROM titan_telemetry WHERE workspace_id=$1 AND ($2::text IS NULL OR signal=$2)
    AND payload#>>'{attributes,identityId}'=$5::text
    AND COALESCE(payload#>>'{attributes,contextId}','${ProjectSettings.defaultContext}')=$6::text
    AND ($3::bigint IS NULL OR sequence<$3::bigint) ORDER BY sequence DESC LIMIT $4`,
} as const;

export const DashboardStyle = `
:root{color-scheme:light dark;--bg:#f3f5f6;--surface:#fff;--muted:#e7e9e9;--border:#858989;--fg:#2b2b2b;--sub:#5c6060;--accent:#f8bb5c;--accent-text:#805000;font:16px/1.6 system-ui,sans-serif;color:var(--fg);background:var(--bg)}
*{box-sizing:border-box}main:focus{outline:none}.side :focus-visible{outline:3px solid #f8bb5c;outline-offset:4px}summary:focus-visible{outline:3px solid var(--accent-text);outline-offset:4px}main>*{min-width:0}h1,h2,h3,h4,p,legend{overflow-wrap:anywhere}button,input,select,summary,.button{min-height:44px}summary{padding:8px 0}.top{flex-wrap:wrap}body{margin:0}a{color:var(--accent-text);text-underline-offset:4px}button,a,input,select,textarea{outline-offset:4px}pre:focus-visible,.mermaid:focus-visible,a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid var(--accent-text)}
.shell{display:grid;grid-template-columns:244px minmax(0,1fr);min-height:100vh}.side{background:var(--fg);color:var(--bg);padding:28px 20px;align-self:start;position:sticky;top:0;max-height:100vh;overflow-y:auto}.brand{font-size:30px;font-weight:850;letter-spacing:-1px;color:var(--accent);text-decoration:none}.side p{color:#d3d6d5;font-size:13px}.side .credit a{color:var(--accent)}.side nav{display:grid;gap:4px;margin:24px 0}.side nav a{padding:10px 12px;color:#f3f5f6;text-decoration:none;border:1px solid transparent;border-radius:6px}.side nav a:hover{background:#3d3d3d;border-color:#666}.side nav a[aria-current=page]:hover{background:var(--accent)}.side nav a[aria-current=page]{background:var(--accent);color:#2b2b2b;border-color:var(--accent)}
main{padding:40px clamp(20px,4vw,64px);max-width:1500px;width:100%}.eyebrow{text-transform:uppercase;letter-spacing:2px;font:12px ui-monospace,monospace;color:var(--sub)}h1{font-size:clamp(28px,4vw,44px);line-height:1.15;letter-spacing:-1.5px;margin:10px 0 16px}h2{font-size:22px;letter-spacing:-.4px;margin:0 0 16px}.top{display:flex;justify-content:space-between;align-items:center;gap:20px}.tag{display:inline-block;background:var(--muted);border:1px solid var(--border);border-radius:20px;padding:3px 12px;font-size:12px;font-weight:650}.tag-accepted,.tag-approved,.tag-active,.tag-trusted,.tag-current{background:#dff3e4;border-color:#2d6a4f;color:#1b4332}.tag-blocked,.tag-failed,.tag-dispute,.tag-quarantined{background:#fde2e2;border-color:#9b2226;color:#660708}.tag-revising,.tag-submitted,.tag-challenged,.tag-waiting,.tag-paused,.tag-challenge,.tag-stale,.tag-uncertain{background:#fff3cd;border-color:#8a5a00;color:#5c3d00}.notice{padding:16px 20px;border-left:4px solid var(--accent);background:var(--surface);margin:24px 0}.notice p{margin:8px 0}.notice summary{padding:0;font-size:14px;min-height:0}.notice[open] summary{margin-bottom:12px}.workspace-caption{max-width:22ch}.create-panel>summary{font-size:18px}.create-panel[open]>summary{margin-bottom:16px}.layout{display:grid;grid-template-columns:minmax(240px,.8fr) minmax(0,1.6fr);gap:24px;align-items:start}.panel{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:24px;margin-bottom:24px}.filters{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin-bottom:24px}label{display:grid;gap:6px;font-size:13px;font-weight:650;min-width:0;max-width:100%;overflow-wrap:anywhere}input,select,textarea{min-width:0}input,select,textarea{font:inherit;background:var(--surface);color:var(--fg);border:1px solid var(--border);border-radius:5px;padding:9px 12px;max-width:100%}textarea{width:100%;font:13px/1.6 ui-monospace,monospace;min-height:260px;resize:vertical}button,.button{font:650 13px/1.6 system-ui,sans-serif;cursor:pointer;background:var(--accent);color:#2b2b2b;border:1px solid transparent;border-radius:5px;padding:10px 18px;text-decoration:none;display:inline-block}.secondary{background:var(--muted);color:var(--fg);border-color:var(--border)}.row{padding:16px;border:1px solid var(--border);border-radius:8px;margin-top:12px}.row.selected{border-color:var(--accent-text);box-shadow:inset 3px 0 var(--accent)}.row-heading h3{min-width:0;overflow-wrap:anywhere}.layout>section{min-width:0}.row-heading{display:flex;align-items:start;justify-content:space-between;gap:12px}.row h3{margin:0;font-size:17px;line-height:1.5}.row h3 a{text-decoration:none}.row h3 a:hover{text-decoration:underline}.row .tag{flex-shrink:0}.row .record-details{padding:0;border:0}.row .record-details summary{font-size:12px;color:var(--sub);font-weight:500}.row dl{font-size:12px;margin:8px 0;overflow-wrap:anywhere}.row dd{margin:4px 0 12px}.row dt{font-weight:650}.meta{font:12px/1.7 ui-monospace,monospace;color:var(--sub);overflow-wrap:anywhere}.row p{margin:8px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.7 ui-monospace,monospace;background:var(--muted);padding:16px;border-radius:5px}.muted{color:var(--sub)}.empty{padding:32px 0;color:var(--sub)}details{border-top:1px solid var(--border);padding:16px 0}summary{cursor:pointer;font-weight:650}details form{margin-top:16px}.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:16px}footer{font-size:12px;color:var(--sub);margin-top:32px;overflow-wrap:anywhere}.skip{position:absolute;left:8px;top:-100px;background:var(--accent);color:#2b2b2b;padding:12px;z-index:2}.skip:focus{top:8px}
@media(prefers-color-scheme:dark){:root{--bg:#2b2b2b;--surface:#333333;--muted:#3d3d3d;--border:#929696;--fg:#f3f5f6;--sub:#d3d6d5;--accent-text:#f8bb5c}.side{background:#242424;color:#f3f5f6}.tag-accepted,.tag-approved,.tag-active,.tag-trusted,.tag-current{background:#1b4332;border-color:#74c69d;color:#d8f3dc}.tag-blocked,.tag-failed,.tag-dispute,.tag-quarantined{background:#660708;border-color:#e56b6f;color:#ffd6d6}.tag-revising,.tag-submitted,.tag-challenged,.tag-waiting,.tag-paused,.tag-challenge,.tag-stale,.tag-uncertain{background:#4d3800;border-color:#f8bb5c;color:#fff0c2}}@media(max-width:1000px){.layout{grid-template-columns:minmax(0,1fr)}}@media(max-width:720px){.shell{grid-template-columns:minmax(0,1fr)}.side{padding:18px 20px;position:static;max-height:none;overflow:visible}.side nav{display:flex;flex-wrap:wrap;margin:16px 0}.side nav a{padding:6px 10px}.side p{margin:4px 0}main{padding-top:24px}.top{align-items:start}.panel{padding:18px}.filters label{flex:1;min-width:120px}}@media(forced-colors:active){.enhanced .json-editor textarea{color:CanvasText!important;-webkit-text-fill-color:CanvasText}.json-editor pre{display:none}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
`;

export const DashboardBrowser = {
  accessProject: "[data-access-project]",
  accessReaders: "[data-access-readers]",
  accessWriters: "[data-access-writers]",
  accessReaderProjects: "[data-access-reader-projects]",
  accessWriterProjects: "[data-access-writer-projects]",
  accessControls:
    "[data-access-project], [data-access-readers], [data-access-writers], [data-access-reader-projects], [data-access-writer-projects], [data-deduplicate]",
  deduplicate: "[data-deduplicate]",
  readerSeparator: /\s+/,
  readerJoin: "\n",
  arraySelector: "[data-array]",
  rowsSelector: "[data-array-rows]",
  rowSelector: "[data-array-row]",
  partSelector: "[data-part]",
  addSelector: "[data-add-row]",
  removeSelector: "[data-remove-row]",
  clickEvent: "click",
  changeEvent: "change",
  diagramSelector: ".mermaid",
  formSelector: "form[data-authoring]",
  editorSelector: "textarea[name=payload]",
  fieldSelector: "[data-field]",
  previewSelector: ".json-preview code",
  inputEvent: "input",
  scrollEvent: "scroll",
  namedSelector: "[data-named-controls]",
  disabled: "disabled",
  enhanced: "enhanced",
  nullable: "nullable",
  previewBox: ".json-preview",
  maxRows: 64,
  domReady: "DOMContentLoaded",
  submitEvent: "submit",
  language: "json",
  strict: "strict",
  theme: "neutral",
  heading: "Diagram could not be rendered. Read its source below.",
  maxText: 24000,
  maxEdges: 200,
  maxDiagrams: 16,
  readyAttribute: "data-dashboard-ready",
  ready: "true",
  invalidJson: "Invalid JSON. Fix the source before saving.",
  empty: "",
} as const;
export const DashboardImages = [
  "dashboard-projects.png",
  "dashboard-projects-mobile.png",
  "installed-about.png",
  "installed-about-mobile.png",
  "dashboard-access-1440.png",
  "dashboard-access-390.png",
  "dashboard-people.png",
  "dashboard-people-mobile.png",
  "authoring-script-320.png",
  "authoring-script-1440.png",
  "authoring-template-320.png",
  "authoring-template-1440.png",
  "component-api-320.png",
  "component-api-1440.png",
  "component-mcp-http-320.png",
  "component-mcp-http-1440.png",
  "component-mcp-stdio-320.png",
  "component-mcp-stdio-1440.png",
  "component-script-320.png",
  "component-script-1440.png",

  "report-a-problem-320.png",
  "report-a-problem-1440.png",
  "workflow-runs.png",
  "private-catalog.png",
  "dashboard-editor.png",
  "dashboard-settings.png",
  "dashboard-settings-mobile.png",
  "dashboard-about.png",
  "dashboard-about-mobile.png",
  "dashboard-skill.png",
  "dashboard-json.png",
  "dashboard-docs-mobile.png",
  "dashboard-persona.png",
  "dashboard-workflow.png",
  "dashboard-knowledge.png",
  "dashboard-docs.png",
  "dashboard-authoring.png",
  "dashboard-telemetry.png",
  "dashboard-dark-mobile.png",
  "dashboard-light.png",
] as const;

export const DashboardRichStyle = `
.article{max-width:900px}.article h2{margin-top:32px}.article h3{margin-top:24px}.article img{max-width:100%;height:auto;border:1px solid var(--border);border-radius:8px}.article code{font-family:ui-monospace,monospace}.article pre{white-space:pre;overflow-x:auto;overflow-wrap:normal}.article blockquote{border-left:3px solid var(--accent);padding-left:20px;margin-left:0}.article a{overflow-wrap:anywhere}.doc-nav{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0}.mermaid{overflow:auto;max-width:100%;padding:16px;background:#fff;color:#2b2b2b;border-radius:8px}.mermaid svg{max-width:100%;height:auto}.json-preview{max-height:300px;overflow:auto}.fields{display:grid;gap:16px;margin:16px 0}.fields textarea{min-height:120px}.hljs-attr,.hljs-keyword,.hljs-selector-tag{color:#8b4e00}.hljs-string,.hljs-title{color:#17643e}.hljs-number,.hljs-literal{color:#6a36a4}.hljs-comment{color:#646868}.source{font-size:12px}.preview-heading{display:flex;justify-content:space-between;align-items:center}.docs-status{border-left:3px solid var(--accent);padding:12px 16px}.field-note{font-size:13px;color:var(--sub)}
@media(prefers-color-scheme:dark){.hljs-attr,.hljs-keyword,.hljs-selector-tag{color:#f8bb5c}.hljs-string,.hljs-title{color:#8fdbad}.hljs-number,.hljs-literal{color:#cfadff}.hljs-comment{color:#afb6b6}}
`;

export const DashboardDocsText = { query: "&doc=" } as const;

export const DashboardBuild = {
  encoding: "base64",
  entry: "./dashboard-client.ts",
  command: "build",
  target: "--target=browser",
  format: "--format=iife",
  env: "--env=disable",
  minify: "--minify",
  pipe: "pipe",
  inherit: "inherit",
  timeout: 60000,
  limit: 8388608,
} as const;

export const DashboardAuthoringStyle = `[data-component-source] label[hidden]{display:none}fieldset{border:1px solid var(--border);border-radius:8px;min-width:0;padding:16px}legend{font-weight:650}.array-row{display:grid;gap:12px;padding:12px 0;border-bottom:1px solid var(--border)}.array-row h4{margin:0}.array-row button{justify-self:start}fieldset>button{margin-top:16px}`;

export const DashboardLayoutStyle = `.shell>main{min-width:0}.article{min-width:0;width:100%;overflow-wrap:anywhere}.doc-nav a{min-width:0;overflow-wrap:anywhere}.article pre,.article details,.article figure{min-width:0;max-width:100%}.article figure{margin:24px 0}.article .mermaid svg{width:auto;max-width:100%!important}`;

export const DashboardEditorStyle = `.enhanced .json-editor{position:relative}.enhanced .json-editor textarea{position:relative;z-index:1;display:block;margin:0;background:transparent;color:transparent;caret-color:var(--fg);white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 ui-monospace,monospace;padding:12px;tab-size:2}.enhanced .json-editor pre{position:absolute;inset:0;z-index:0;margin:0;max-height:none;overflow:hidden;padding:13px;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 ui-monospace,monospace;border:0;tab-size:2}.enhanced .json-editor textarea::selection{background:#f8bb5c66;color:transparent}.fields>legend{font-size:13px}.fields{border:0;padding:0}.array-row dl{font-size:14px}dd{margin-left:0;margin-bottom:12px}`;

export const DashboardImageGuides: Readonly<Record<string, string>> = {
  "dashboard-projects.png": "project-spaces",
  "dashboard-projects-mobile.png": "project-spaces",
  "dashboard-access-1440.png": "account-sign-in",
  "dashboard-access-390.png": "account-sign-in",
  "private-catalog.png": "private-catalog-items",
  "installed-about.png": "about-and-startup",
  "installed-about-mobile.png": "about-and-startup",
  "dashboard-people.png": "people-and-access",
  "dashboard-people-mobile.png": "people-and-access",
  "authoring-script-320.png": "native-authoring",
  "authoring-script-1440.png": "native-authoring",
  "authoring-template-320.png": "native-authoring",
  "authoring-template-1440.png": "native-authoring",
  "component-api-320.png": "component-authoring",
  "component-api-1440.png": "component-authoring",
  "component-mcp-http-320.png": "component-authoring",
  "component-mcp-http-1440.png": "component-authoring",
  "component-mcp-stdio-320.png": "component-authoring",
  "component-mcp-stdio-1440.png": "component-authoring",
  "component-script-320.png": "component-authoring",
  "component-script-1440.png": "component-authoring",

  "report-a-problem-320.png": "report-a-problem",
  "report-a-problem-1440.png": "report-a-problem",
  "workflow-runs.png": "workflow-runs",
  "dashboard-editor.png": "dashboard-interactions",
  "dashboard-settings.png": "workspace-settings",
  "dashboard-settings-mobile.png": "workspace-settings",
  "dashboard-about.png": "about-and-startup",
  "dashboard-about-mobile.png": "about-and-startup",
};

export const DashboardInteraction = {
  compactQuery: "(max-width:720px)",
  labelSelector: ".markdown-field",
  redirect: "error",
  newline: "\n",
  menuSelector: "[data-menu-toggle]",
  navSelector: "#workspace-menu",
  expanded: "aria-expanded",
  true: "true",
  false: "false",
  previewSelector: "[data-content-preview]",
  toolbarSelector: "[data-markdown-action]",
  markdownField: "textarea[data-value-type=text]",
  pickerSelector: "[data-picker]",
  pickerSearch: "[data-picker-search]",
  pickerNext: "[data-picker-next]",
  pickerResults: "[data-picker-results]",
  pickerQuery: "[data-picker-query]",
  pickerStatus: "[data-picker-status]",
  pickerChoice: "[data-picker-choice]",
  rowSelector: "[data-array-row]",
  pageSize: 5,
  timeoutMs: 10000,
  previewDelayMs: 250,
  liveSelector: "[data-live-status]",
  liveTimeSelector: "[data-live-time]",
  liveReloadSelector: "[data-live-reload]",
  pageHide: "pagehide",
  frameSeparator: "\n\n",
  dataPrefix: "data: ",
  maxFrame: 65536,
  retryMs: 1000,
  streamMs: 65000,
  marks: {
    bold: ["**", "**"],
    italic: ["*", "*"],
    heading: ["\n## ", "\n"],
    list: ["\n- ", "\n"],
    code: ["\n```\n", "\n```\n"],
    link: ["[", "](https://example.com)"],
  },
} as const;
export const DashboardInteractionStyle = `
.menu-toggle{background:transparent;color:inherit;border:1px solid #666;margin-top:16px}.side nav[hidden]{display:none}.live-status{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:16px 0;font-size:13px}.live-status p{margin:0}.markdown-toolbar{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.markdown-toolbar button{padding:8px 12px;min-height:44px}.content-preview{border:1px solid var(--border);border-radius:8px;padding:16px;margin:16px 0;max-height:600px;overflow:auto}.content-preview:empty{display:none}.picker-results{display:grid;gap:8px;margin-top:12px}.picker-results button{text-align:left;overflow-wrap:anywhere}.picker-search{display:flex;gap:8px;flex-wrap:wrap}.picker-search input{min-width:0;flex:1}.picker-status{font-size:13px}
`;

export const DashboardAccessibility = {
  focusable: "input:not([type=hidden]),textarea:not([hidden]),select,button",
  lastRow: "[data-array-row]:last-child",
  escape: "Escape",
  enter: "Enter",
  pauseSelector: "[data-live-pause]",
  pressed: "aria-pressed",
  keydown: "keydown",
} as const;
