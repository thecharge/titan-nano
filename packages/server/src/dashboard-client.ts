import { DashboardAccessibility, DashboardBrowser, DashboardInteraction } from "@titan/constants";
import {
  DashboardLiveMessages,
  dashboardArrayRows,
  dashboardArrayValue,
  dashboardNewRow,
  dashboardPreview,
  highlightDashboard,
} from "@titan/messages";
import mermaid from "mermaid";
import { componentControls, refreshConnection } from "./dashboard-components.ts";
import { liveUpdates } from "./dashboard-live.ts";
import { catalogPickers } from "./dashboard-picker.ts";
import { refreshStudio, workflowStudio } from "./dashboard-studio.ts";

function refreshJson(form: HTMLFormElement): void {
  const editor = form.querySelector<HTMLTextAreaElement>(DashboardBrowser.editorSelector);
  const preview = form.querySelector<HTMLElement>(DashboardBrowser.previewSelector);
  if (!editor || !preview) return;
  if (editor.value.length > DashboardBrowser.maxText) {
    preview.textContent = editor.value;
    return;
  }
  preview.innerHTML = highlightDashboard(editor.value, DashboardBrowser.language);
}
function readFields(form: HTMLFormElement): void {
  const editor = form.querySelector<HTMLTextAreaElement>(DashboardBrowser.editorSelector);
  if (!editor) return;
  try {
    readFieldsContent(form, editor);
  } catch {
    editor.setCustomValidity(DashboardBrowser.invalidJson);
  }
}
function readFieldsContent(form: HTMLFormElement, editor: HTMLTextAreaElement): void {
  const parsed = JSON.parse(editor.value);
  for (const field of form.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >(DashboardBrowser.fieldSelector)) {
    if (field.dataset.field)
      parsed.content[field.dataset.field] =
        field.dataset.valueType === DashboardBrowser.language
          ? JSON.parse(field.value)
          : field.dataset.valueType === DashboardBrowser.nullable
            ? field.value || null
            : field.value;
  }
  const project = form.querySelector<HTMLInputElement>(DashboardBrowser.accessProject);
  const readers = form.querySelector<HTMLTextAreaElement>(DashboardBrowser.accessReaders);
  const writers = form.querySelector<HTMLTextAreaElement>(DashboardBrowser.accessWriters);
  const readerProjects = form.querySelector<HTMLTextAreaElement>(
    DashboardBrowser.accessReaderProjects,
  );
  const writerProjects = form.querySelector<HTMLTextAreaElement>(
    DashboardBrowser.accessWriterProjects,
  );
  if (project && readers && writers)
    parsed.content.access = {
      projectId: project.value || null,
      readers: readers.value.split(DashboardBrowser.readerSeparator).filter(Boolean),
      writers: writers.value.split(DashboardBrowser.readerSeparator).filter(Boolean),
      ...(readerProjects?.value
        ? {
            readerProjects: readerProjects.value
              .split(DashboardBrowser.readerSeparator)
              .filter(Boolean),
          }
        : {}),
      ...(writerProjects?.value
        ? {
            writerProjects: writerProjects.value
              .split(DashboardBrowser.readerSeparator)
              .filter(Boolean),
          }
        : {}),
    };
  const deduplicate = form.querySelector<HTMLInputElement>(DashboardBrowser.deduplicate);
  if (deduplicate) parsed.deduplicate = deduplicate.checked;
  editor.value = JSON.stringify(parsed, null, 2);
  editor.setCustomValidity(DashboardBrowser.empty);
}
function readJson(form: HTMLFormElement): void {
  const editor = form.querySelector<HTMLTextAreaElement>(DashboardBrowser.editorSelector);
  if (!editor) return;
  try {
    readJsonContent(form, editor);
  } catch {
    editor.setCustomValidity(DashboardBrowser.invalidJson);
  }
}
function readJsonContent(form: HTMLFormElement, editor: HTMLTextAreaElement): void {
  const parsed = JSON.parse(editor.value);
  for (const field of form.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >(DashboardBrowser.fieldSelector)) {
    if (field.dataset.field)
      field.value =
        field.dataset.valueType === DashboardBrowser.language
          ? JSON.stringify(parsed.content[field.dataset.field], null, 2)
          : parsed.content[field.dataset.field];
  }
  refreshConnection(form);
  for (const fieldset of form.querySelectorAll<HTMLElement>(DashboardBrowser.arraySelector)) {
    const rows = fieldset.querySelector<HTMLElement>(DashboardBrowser.rowsSelector);
    if (rows && fieldset.dataset.array)
      rows.innerHTML = dashboardArrayRows(
        fieldset.dataset.array,
        JSON.stringify(parsed.content[fieldset.dataset.array]),
      );
  }
  refreshStudio(form);
  const project = form.querySelector<HTMLInputElement>(DashboardBrowser.accessProject);
  const readers = form.querySelector<HTMLTextAreaElement>(DashboardBrowser.accessReaders);
  const writers = form.querySelector<HTMLTextAreaElement>(DashboardBrowser.accessWriters);
  if (project && readers && writers) {
    project.value = parsed.content.access?.projectId ?? DashboardBrowser.empty;
    readers.value = (parsed.content.access?.readers ?? []).join(DashboardBrowser.readerJoin);
    writers.value = (parsed.content.access?.writers ?? []).join(DashboardBrowser.readerJoin);
  }
  const readerProjects = form.querySelector<HTMLTextAreaElement>(
    DashboardBrowser.accessReaderProjects,
  );
  const writerProjects = form.querySelector<HTMLTextAreaElement>(
    DashboardBrowser.accessWriterProjects,
  );
  if (readerProjects)
    readerProjects.value = (parsed.content.access?.readerProjects ?? []).join(
      DashboardBrowser.readerJoin,
    );
  if (writerProjects)
    writerProjects.value = (parsed.content.access?.writerProjects ?? []).join(
      DashboardBrowser.readerJoin,
    );
  const deduplicate = form.querySelector<HTMLInputElement>(DashboardBrowser.deduplicate);
  if (deduplicate) deduplicate.checked = parsed.deduplicate === true;
  editor.setCustomValidity(DashboardBrowser.empty);
}
function authoring(): void {
  for (const form of document.querySelectorAll<HTMLFormElement>(DashboardBrowser.formSelector)) {
    const editor = form.querySelector<HTMLTextAreaElement>(DashboardBrowser.editorSelector);
    editor?.addEventListener(DashboardBrowser.inputEvent, () => readJson(form));
    for (const field of form.querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >(DashboardBrowser.fieldSelector))
      field.addEventListener(DashboardBrowser.inputEvent, () => readFields(form));
    for (const control of form.querySelectorAll(DashboardBrowser.accessControls))
      control.addEventListener(DashboardBrowser.inputEvent, () => readFields(form));
    form.querySelector(DashboardBrowser.namedSelector)?.removeAttribute(DashboardBrowser.disabled);
    form.classList.add(DashboardBrowser.enhanced);
    editor?.addEventListener(DashboardBrowser.scrollEvent, () => {
      const preview = form.querySelector<HTMLElement>(DashboardBrowser.previewBox);
      if (preview) {
        preview.scrollTop = editor.scrollTop;
        preview.scrollLeft = editor.scrollLeft;
      }
    });
    componentControls(form);
    arrays(form);
    workflowStudio(form);
    enhance(form);
    catalogPickers(form);
    refreshJson(form);
  }
}
function arrays(form: HTMLFormElement): void {
  for (const fieldset of form.querySelectorAll<HTMLElement>(DashboardBrowser.arraySelector)) {
    fieldset.addEventListener(DashboardBrowser.clickEvent, (event) =>
      arrayClick(form, fieldset, event),
    );
    fieldset.addEventListener(DashboardBrowser.inputEvent, () => syncArray(form, fieldset));
  }
}
function arrayClick(form: HTMLFormElement, fieldset: HTMLElement, event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const rows = fieldset.querySelector<HTMLElement>(DashboardBrowser.rowsSelector);
  const field = fieldset.querySelector<HTMLTextAreaElement>(DashboardBrowser.fieldSelector);
  if (!rows || !field || !fieldset.dataset.array) return;
  const adding = Boolean(target.closest(DashboardBrowser.addSelector));
  const removing = Boolean(target.closest(DashboardBrowser.removeSelector));
  if (!adding && !removing) return;
  if (adding) {
    const values = JSON.parse(field.value);
    if (values.length >= DashboardBrowser.maxRows) return;
    values.push(JSON.parse(dashboardNewRow(fieldset.dataset.array)));
    field.value = JSON.stringify(values);
    rows.innerHTML = dashboardArrayRows(fieldset.dataset.array, field.value);
    rows
      .querySelector(DashboardAccessibility.lastRow)
      ?.querySelector<HTMLElement>(DashboardAccessibility.focusable)
      ?.focus();
  }
  if (removing) {
    target.closest(DashboardBrowser.rowSelector)?.remove();
    fieldset.querySelector<HTMLElement>(DashboardBrowser.addSelector)?.focus();
  }
  syncArray(form, fieldset);
  refreshStudio(form);
  form.dispatchEvent(new Event(DashboardBrowser.inputEvent, { bubbles: true }));
}
function syncArray(form: HTMLFormElement, fieldset: HTMLElement): void {
  const field = fieldset.querySelector<HTMLTextAreaElement>(DashboardBrowser.fieldSelector);
  if (!field || !fieldset.dataset.array) return;
  const rows = [...fieldset.querySelectorAll<HTMLElement>(DashboardBrowser.rowSelector)].map(
    (row) =>
      Object.fromEntries(
        [
          ...row.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
            DashboardBrowser.partSelector,
          ),
        ].map((part) => [part.dataset.part ?? DashboardBrowser.empty, part.value]),
      ),
  );
  field.value = JSON.stringify(dashboardArrayValue(fieldset.dataset.array, rows));
  readFields(form);
}
async function diagrams(): Promise<void> {
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: DashboardBrowser.strict,
    theme: DashboardBrowser.theme,
    maxTextSize: DashboardBrowser.maxText,
    maxEdges: DashboardBrowser.maxEdges,
    suppressErrorRendering: true,
    flowchart: { htmlLabels: false },
  });
  const nodes = [...document.querySelectorAll<HTMLElement>(DashboardBrowser.diagramSelector)].slice(
    0,
    DashboardBrowser.maxDiagrams,
  );
  for (const node of nodes) await renderDiagram(node);
}
let queuedDiagram: HTMLElement | undefined;
let diagramRunning = false;
async function renderDiagram(node: HTMLElement): Promise<void> {
  queuedDiagram = node;
  if (diagramRunning) return;
  diagramRunning = true;
  try {
    await drawQueuedDiagrams();
  } finally {
    diagramRunning = false;
  }
}
async function drawQueuedDiagrams(): Promise<void> {
  while (queuedDiagram) {
    const current = queuedDiagram;
    queuedDiagram = undefined;
    if (current.isConnected) await drawDiagram(current);
  }
}
async function drawDiagram(node: HTMLElement): Promise<void> {
  const source = node.textContent ?? DashboardBrowser.empty;
  try {
    if (source.length > DashboardBrowser.maxText) throw new RangeError(DashboardBrowser.heading);
    await mermaid.run({ nodes: [node] });
  } catch {
    node.textContent = DashboardBrowser.heading;
  }
}
export function initializeDashboard(): void {
  menu();
  authoring();
  liveUpdates();
  diagrams()
    .finally(() =>
      document.documentElement.setAttribute(
        DashboardBrowser.readyAttribute,
        DashboardBrowser.ready,
      ),
    )
    .catch(() => undefined);
}
document.addEventListener(DashboardBrowser.domReady, initializeDashboard, { once: true });

function menu(): void {
  const button = document.querySelector<HTMLButtonElement>(DashboardInteraction.menuSelector);
  const navigation = document.querySelector<HTMLElement>(DashboardInteraction.navSelector);
  if (!button || !navigation) return;
  if (window.matchMedia(DashboardInteraction.compactQuery).matches) {
    navigation.hidden = true;
    button.setAttribute(DashboardInteraction.expanded, DashboardInteraction.false);
  }
  navigation.addEventListener(DashboardAccessibility.keydown, (event) => {
    if (event.key !== DashboardAccessibility.escape) return;
    navigation.hidden = true;
    button.setAttribute(DashboardInteraction.expanded, DashboardInteraction.false);
    button.focus();
  });
  button.addEventListener(DashboardBrowser.clickEvent, () => {
    navigation.hidden = !navigation.hidden;
    button.setAttribute(
      DashboardInteraction.expanded,
      navigation.hidden ? DashboardInteraction.false : DashboardInteraction.true,
    );
  });
}
function enhance(form: HTMLFormElement): void {
  let timer: ReturnType<typeof setTimeout>;
  form.addEventListener(DashboardBrowser.inputEvent, () => {
    clearTimeout(timer);
    timer = setTimeout(() => draftPreview(form), DashboardInteraction.previewDelayMs);
  });
  form.addEventListener(DashboardBrowser.clickEvent, (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const button = target.closest<HTMLElement>(DashboardInteraction.toolbarSelector);
    if (button) formatMarkdown(button);
  });
  draftPreview(form, false);
}
function formatMarkdown(button: HTMLElement): void {
  const editor = button
    .closest(DashboardInteraction.labelSelector)
    ?.querySelector<HTMLTextAreaElement>(DashboardInteraction.markdownField);
  const marks = Object.entries(DashboardInteraction.marks).find(
    ([key]) => key === button.dataset.markdownAction,
  )?.[1];
  if (!editor || !marks) return;
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const value = marks[0] + editor.value.slice(start, end) + marks[1];
  editor.setRangeText(value, start, end);
  editor.focus();
  editor.setSelectionRange(start + marks[0].length, start + value.length - marks[1].length);
  editor.dispatchEvent(new Event(DashboardBrowser.inputEvent, { bubbles: true }));
}
function draftPreview(form: HTMLFormElement, render = true): void {
  const editor = form.querySelector<HTMLTextAreaElement>(DashboardBrowser.editorSelector);
  const preview = form.querySelector<HTMLElement>(DashboardInteraction.previewSelector);
  if (!editor || !preview) return;
  refreshJson(form);
  if (editor.value.length > DashboardBrowser.maxText) {
    preview.textContent = DashboardLiveMessages.previewLimited;
    return;
  }
  try {
    preview.innerHTML = dashboardPreview(JSON.stringify(JSON.parse(editor.value).content));
    const diagram = preview.querySelector<HTMLElement>(DashboardBrowser.diagramSelector);
    if (diagram && render) void renderDiagram(diagram);
  } catch {
    preview.textContent = DashboardLiveMessages.previewFailed;
  }
}
