import { spyOn } from "bun:test";
import { DashboardInteraction } from "@titan/constants";
import {
  type HTMLElement,
  type HTMLFormElement,
  type HTMLInputElement,
  type HTMLTextAreaElement,
  Window,
} from "happy-dom";
import { FixtureDatabase, skill } from "./catalog.ts";
import { wireFrame } from "./sdk-wire.ts";
import { serverFixture } from "./server.ts";

let loaded = false;

export async function dashboardDom(mode: string) {
  const fixture = await serverFixture();
  const kind = mode.startsWith("workflow")
    ? "workflow"
    : ["knowledge", "persona", "component", "template", "script"].includes(mode)
      ? mode
      : "skill";
  const url = new URL(`/dashboard?kind=${kind}`, fixture.server.url);
  const nativeFetch = globalThis.fetch;
  const html = await (await nativeFetch(url)).text();
  if (mode.startsWith("picker"))
    await fixture.catalog.create(fixture.identity, {
      requestKey: crypto.randomUUID(),
      content: skill(),
    });
  if (mode === "live-denied" || mode === "picker-denied")
    await fixture.database.unsafe(FixtureDatabase.revoke, [
      fixture.identity.workspaceId,
      fixture.identity.identityId,
    ]);
  const state = installDomFetch(fixture, mode, nativeFetch, () => window);
  const window = new Window({
    url:
      mode === "live-people"
        ? new URL("/dashboard?view=people", fixture.server.url).href
        : mode === "live-run"
          ? new URL(
              "/dashboard?view=runs&id=00000000-0000-4000-8000-000000000033",
              fixture.server.url,
            ).href
          : url.href,
    settings: {
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableComputedStyleRendering: true,
    },
  });
  const keys = [
    "window",
    "document",
    "location",
    "HTMLElement",
    "HTMLInputElement",
    "HTMLTextAreaElement",
    "HTMLSelectElement",
    "HTMLFormElement",
    "Event",
    "KeyboardEvent",
    "MouseEvent",
  ];
  let reloads = 0;
  const reload = spyOn(window.location, "reload").mockImplementation(() => {
    reloads++;
  });
  const originalQuery = window.document.querySelectorAll;
  const query = spyOn(window.document, "querySelectorAll").mockImplementation(
    (selector: string) => {
      if (mode === "diagram-initialize-failure" && selector === ".mermaid")
        throw new Error("Synthetic diagram initialization failure");
      return Reflect.apply(originalQuery, window.document, [selector]);
    },
  );
  const saved = new Map(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  try {
    installGlobals(window, keys);
    return { ...(await inspectDom(window, fixture, mode, html)), ...state, reloads };
  } finally {
    reload.mockRestore();
    query.mockRestore();
    window.dispatchEvent(new window.Event("pagehide"));
    await Bun.sleep(20);
    await window.happyDOM.close();
    globalThis.fetch = nativeFetch;
    restoreGlobals(saved);
    await fixture.close();
  }
}

function installDomFetch(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  mode: string,
  nativeFetch: typeof fetch,
  getWindow: () => Window,
) {
  const state = { cancelled: false, liveRequest: "", liveInput: "", pickerRequests: 0 };
  globalThis.fetch = Object.assign(
    (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      if (String(input).endsWith("/api/catalog.list")) state.pickerRequests++;
      if (["live-people", "live-run", "live-overflow", "live-frame-overflow"].includes(mode)) {
        state.liveRequest = String(input);
        state.liveInput = String(init?.body);
        const frame = mode.includes("overflow")
          ? "x".repeat(DashboardInteraction.maxFrame + 1) +
            (mode === "live-frame-overflow" ? "\n\n" : "")
          : wireFrame("\n");
        return Promise.resolve(
          new Response(frame, { headers: { "content-type": "text/event-stream" } }),
        );
      }
      if (mode === "live-clean-close" && String(input).includes("events.read"))
        return Promise.resolve(
          new Response(
            new ReadableStream<Uint8Array>({
              pull(controller) {
                controller.enqueue(new TextEncoder().encode(wireFrame("\n")));
                queueMicrotask(() => {
                  const window = getWindow();
                  window.dispatchEvent(new window.Event("pagehide"));
                });
              },
              cancel() {
                state.cancelled = true;
                throw new Error("Synthetic browser reader close failure");
              },
            }),
            { headers: { "content-type": "text/event-stream" } },
          ),
        );
      if (mode === "live-retry" && String(input).includes("events.read"))
        return Promise.resolve(new Response(null, { status: 503 }));
      return nativeFetch(
        typeof input === "string" ? new URL(input, fixture.server.url) : input,
        init,
      );
    },
    { preconnect: nativeFetch.preconnect },
  );
  return state;
}

function installGlobals(window: Window, keys: readonly string[]): void {
  for (const key of keys)
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value: Reflect.get(window, key),
    });
}

function restoreGlobals(saved: ReadonlyMap<string, PropertyDescriptor | undefined>): void {
  for (const [key, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
}

async function inspectDom(
  window: Window,
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  mode: string,
  html: string,
) {
  window.document.body.innerHTML = html;
  if (mode === "compact") window.happyDOM.setWindowSize({ width: 320, height: 640 });
  const live = window.document.querySelector("[data-live-status]");
  if (!mode.startsWith("live")) live?.remove();
  const initial = !loaded;
  loaded = true;
  const entry = await import("@titan/server/dashboard");
  if (initial) window.document.dispatchEvent(new window.Event("DOMContentLoaded"));
  else entry.initializeDashboard();
  await Bun.sleep(20);
  const form = window.document.querySelector<HTMLFormElement>("form[data-authoring]");
  if (!form) throw new Error("Missing authoring form.");
  const editor = form.querySelector<HTMLTextAreaElement>("textarea[name=payload]");
  if (!editor) throw new Error("Missing JSON editor.");
  editDomFields(window, form, editor, mode);
  const pickerPrevented = await exerciseDom(form, window, mode);
  if (mode === "project-readers" || mode === "project-writers") {
    const selector =
      mode === "project-readers"
        ? "[data-access-reader-projects]"
        : "[data-access-writer-projects]";
    const field = form.querySelector<HTMLTextAreaElement>(selector);
    if (!field) throw new Error("Missing project sharing field.");
    field.value = "00000000-0000-4000-8000-000000000033";
    field.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  if (mode === "access") {
    const readers = form.querySelector<HTMLTextAreaElement>("[data-access-readers]");
    if (!readers) throw new Error("Missing access editor");
    readers.value = "00000000-0000-4000-8000-000000000001";
    readers.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  if (mode === "live-reload")
    window.document.querySelector<HTMLInputElement>("[data-live-reload]")?.click();
  if (mode === "live-paused")
    window.document.querySelector<HTMLInputElement>("[data-live-pause]")?.click();
  if (mode === "live" || mode === "live-paused") {
    await fixture.catalog.create(fixture.identity, {
      requestKey: crypto.randomUUID(),
      content: {
        kind: "skill",
        title: "Live fixture change",
        instructions: "Read current work",
        dependencies: [],
      },
    });
  }
  const deadline = Date.now() + 3000;
  while (
    (mode === "live" || mode === "live-paused") &&
    !live?.getAttribute("data-cursor") &&
    Date.now() < deadline
  )
    await Bun.sleep(50);
  await Bun.sleep(300);
  return {
    value: editor.value,
    valid: editor.validity.valid,
    enhanced: form.classList.contains("enhanced"),
    live: live?.textContent,
    cursor: live?.getAttribute("data-cursor"),
    selected: form.querySelector("[data-picker-status]")?.textContent,
    paused: live?.getAttribute("data-paused"),
    rowCount: form.querySelectorAll("[data-array-row]").length,
    namedTitle: form.querySelector<HTMLInputElement>('[data-field="title"]')?.value,
    preview: form.querySelector("[data-content-preview]")?.textContent,
    pickerPrevented,
    pickerOriginal: form.dataset.pickerOriginal ?? "",
  };
}

function editDomFields(
  window: Window,
  form: HTMLFormElement,
  editor: HTMLTextAreaElement,
  mode: string,
): void {
  if (mode === "named") {
    const title = form.querySelector<HTMLInputElement>('[data-field="title"]');
    if (!title) throw new Error("Missing title.");
    title.value = "New private skill";
    title.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  if (mode === "json") {
    const value = JSON.parse(editor.value);
    value.content.title = "New private skill";
    editor.value = JSON.stringify(value);
    editor.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  if (mode === "invalid") {
    editor.value = "{";
    editor.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  if (mode === "large") {
    editor.value = "x".repeat(131073);
    editor.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  if (mode === "invalid-field") {
    editor.value = "{";
    form
      .querySelector<HTMLInputElement>('[data-field="title"]')
      ?.dispatchEvent(new window.Event("input"));
  }
}

async function exerciseDom(form: HTMLFormElement, window: Window, mode: string) {
  const menu = window.document.querySelector<HTMLInputElement>("[data-menu-toggle]");
  menu?.click();
  window.document
    .querySelector("#workspace-menu")
    ?.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  const editor = form.querySelector<HTMLTextAreaElement>("textarea[name=payload]");
  editor?.dispatchEvent(new window.Event("scroll"));
  if (
    ["knowledge", "persona", "workflow", "component", "template", "array", "remove"].includes(
      mode,
    ) ||
    mode.startsWith("picker")
  ) {
    for (const button of form.querySelectorAll<HTMLInputElement>("[data-add-row]")) button.click();
    const part = form.querySelector<HTMLInputElement>("[data-part]");
    part?.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  if (mode === "remove") form.querySelector<HTMLInputElement>("[data-remove-row]")?.click();
  if (mode === "component") {
    const type = form.querySelector<HTMLInputElement>("[data-component-part=type]");
    if (!type) throw new Error("Missing component type.");
    type.value = "mcp-stdio";
    type.dispatchEvent(new window.Event("input", { bubbles: true }));
    type.value = "script";
    type.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  if (mode === "toolbar") {
    const markdown = form.querySelector<HTMLTextAreaElement>("textarea[data-value-type=text]");
    markdown?.setSelectionRange(0, 4);
    form.querySelector<HTMLInputElement>("[data-markdown-action=bold]")?.click();
  }
  if (mode === "array" || mode === "persona" || mode === "workflow") {
    const query = form.querySelector<HTMLInputElement>("[data-picker-query]");
    query?.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await Bun.sleep(30);
  }
  if (mode === "workflow-studio") exerciseWorkflowStudio(form, window);
  if (mode.startsWith("picker")) {
    form.dataset.pickerOriginal = editor?.value ?? "";
    return exercisePicker(form, window, mode);
  }
  return false;
}

function exerciseWorkflowStudio(form: HTMLFormElement, window: Window): void {
  const addButton = form.querySelector<HTMLInputElement>("[data-add-row]");
  addButton?.click();
  addButton?.click();
  const rows = [...form.querySelectorAll<HTMLElement>("[data-array-row]")];
  const firstKey = rows[0]?.querySelector<HTMLInputElement>('[data-part="key"]');
  const secondKey = rows[1]?.querySelector<HTMLInputElement>('[data-part="key"]');
  if (firstKey && secondKey) {
    firstKey.value = "fetch_api";
    firstKey.dispatchEvent(new window.Event("input", { bubbles: true }));
    secondKey.value = "render_note";
    secondKey.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  const firstKind = rows[0]?.querySelector<HTMLInputElement>("[data-step-kind]");
  if (firstKind) {
    firstKind.value = "component";
    firstKind.dispatchEvent(new window.Event("change", { bubbles: true }));
    firstKind.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  const secondKind = rows[1]?.querySelector<HTMLInputElement>("[data-step-kind]");
  if (secondKind) {
    secondKind.value = "template";
    secondKind.dispatchEvent(new window.Event("change", { bubbles: true }));
    secondKind.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  const mapping = rows[1]?.querySelector<HTMLTextAreaElement>('[data-part="inputMapping"]');
  if (mapping) {
    mapping.value = "status={{steps.fetch_api.output}}";
    mapping.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  const pill = rows[1]?.querySelector<HTMLInputElement>('[data-after-step="fetch_api"]');
  pill?.click();
  const toggleBack = rows[1]?.querySelector<HTMLInputElement>('[data-after-step="fetch_api"]');
  toggleBack?.click();
  rows[1]?.querySelector<HTMLInputElement>('[data-after-step="fetch_api"]')?.click();
  rows[1]?.querySelector<HTMLElement>("h4")?.click();
}

async function exercisePicker(form: HTMLFormElement, window: Window, mode: string) {
  const query = form.querySelector<HTMLInputElement>("[data-picker-query]");
  const search = form.querySelector<HTMLInputElement>("[data-picker-search]");
  if (!query || !search) throw new Error("Missing catalog picker controls.");
  if (mode === "picker-ignore") {
    query.click();
    return false;
  }
  const key = new window.KeyboardEvent("keydown", {
    key: mode === "picker-other-key" ? "Escape" : "Enter",
    bubbles: true,
    cancelable: true,
  });
  if (mode === "picker-enter" || mode === "picker-other-key") query.dispatchEvent(key);
  else search.click();
  if (mode === "picker-other-key") return key.defaultPrevented;
  if (mode === "picker-busy") search.click();
  const deadline = Date.now() + 1000;
  while (
    !form.querySelector("[data-picker-choice]") &&
    mode !== "picker-denied" &&
    Date.now() < deadline
  )
    await Bun.sleep(20);
  form.querySelector<HTMLInputElement>("[data-picker-choice]")?.click();
  return key.defaultPrevented;
}
