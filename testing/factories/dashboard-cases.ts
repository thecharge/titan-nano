export const accessibilityCases = [
  { view: "access", theme: "light", width: 1440 },
  { view: "access", theme: "dark", width: 320 },
  { view: "skill", theme: "light", width: 1440 },
  { view: "skill", theme: "dark", width: 320 },
  { view: "workflow", theme: "light", width: 320 },
  { view: "persona", theme: "dark", width: 1440 },
  { view: "knowledge", theme: "light", width: 1440 },
  { view: "settings", theme: "dark", width: 320 },
  { view: "about", theme: "light", width: 320 },
  { view: "telemetry", theme: "dark", width: 1440 },
  { view: "docs", theme: "light", width: 320 },
  { view: "people", theme: "light", width: 1440 },
  { view: "people", theme: "dark", width: 320 },
  { view: "campaigns", theme: "light", width: 1440 },
  { view: "specs", theme: "dark", width: 320 },
  { view: "boards", theme: "light", width: 320 },
  { view: "ingestion", theme: "dark", width: 1440 },
  { view: "steering", theme: "light", width: 1440 },
  { view: "automations", theme: "dark", width: 320 },
  { view: "executors", theme: "light", width: 1440 },
  { view: "reliability", theme: "dark", width: 320 },
  { view: "adapters", theme: "light", width: 320 },
  { view: "orgs", theme: "dark", width: 1440 },
];

export const dashboardPerformanceCases = [
  { kind: "skill", oversized: false, width: 1440 },
  { kind: "workflow", oversized: false, width: 390 },
  { kind: "skill", oversized: true, width: 390 },
  { kind: "workflow", oversized: true, width: 1440 },
];

export const authoringCases = [
  {
    mode: "skill",
    removed: false,
    preview: /<strong>Read the result<\/strong>/,
    source: /\*\*Read the result\*\*/,
  },
  { mode: "workflow", removed: true, preview: /<svg[\s\S]*review/, source: /review/ },
  { mode: "unsafe", removed: false, preview: /&lt;script&gt;/, source: /window.injected/ },
  { mode: "invalid", removed: false, preview: /Fix the fields or JSON/, source: /\{broken/ },
];
export const pickerCases = [
  {
    mode: "skill",
    first: 5,
    second: 1,
    status: /Saved version selected|Choose a saved version/,
    id: /^[a-f0-9-]{36}$/,
  },
  {
    mode: "persona",
    first: 5,
    second: 1,
    status: /Saved version selected|Choose a saved version/,
    id: /^[a-f0-9-]{36}$/,
  },
  { mode: "empty", first: 0, second: 0, status: /No matching items/, id: /^$/ },
  { mode: "denied", first: 0, second: 0, status: /could not be loaded/, id: /^$/ },
];
export const liveCases = [
  {
    mode: "connected",
    requests: 1,
    next: undefined,
    status: /Saved changes received/,
    cursor: /^[1-9][0-9]*$/,
    time: /^\d{4}-/,
  },
  {
    mode: "reconnect",
    requests: 2,
    next: "1",
    status: /Saved changes received/,
    cursor: /^[1-9][0-9]*$/,
    time: /^\d{4}-/,
  },
  {
    mode: "malformed",
    requests: 2,
    next: "0",
    status: /Saved changes received/,
    cursor: /^[1-9][0-9]*$/,
    time: /^\d{4}-/,
  },
  {
    mode: "denied",
    requests: 1,
    next: undefined,
    status: /Check your access/,
    cursor: /^$/,
    time: /^$/,
  },
];
