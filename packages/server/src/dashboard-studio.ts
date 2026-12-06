import { DashboardBrowser, DashboardControlValues, DashboardStudio } from "@titan/constants";

export function workflowStudio(form: HTMLFormElement): void {
  const fieldset = form.querySelector<HTMLElement>(DashboardStudio.stepsSelector);
  if (!fieldset) return;
  fieldset.addEventListener(DashboardBrowser.changeEvent, (event) => {
    if (
      event.target instanceof HTMLElement &&
      event.target.matches(DashboardStudio.stepKindSelector)
    )
      refreshStudio(form);
  });
  fieldset.addEventListener(DashboardBrowser.inputEvent, (event) => {
    if (
      event.target instanceof HTMLElement &&
      (event.target.matches(DashboardStudio.stepKeySelector) ||
        event.target.matches(DashboardStudio.afterInputSelector))
    )
      refreshStudio(form);
  });
  fieldset.addEventListener(DashboardBrowser.clickEvent, (event) => {
    toggleAfterPill(fieldset, event);
  });
  refreshStudio(form);
}

function stepKeyValue(row: HTMLElement): string {
  const input = row.querySelector<HTMLInputElement>(DashboardStudio.stepKeySelector);
  return input ? input.value.trim() : DashboardBrowser.empty;
}

export function refreshStudio(form: HTMLFormElement): void {
  const fieldset = form.querySelector<HTMLElement>(DashboardStudio.stepsSelector);
  if (!fieldset) return;
  const rows = [...fieldset.querySelectorAll<HTMLElement>(DashboardBrowser.rowSelector)];
  const keys = rows.map(stepKeyValue).filter(Boolean);
  for (const row of rows) {
    updateStepSections(row);
    renderAfterPills(row, keys);
  }
}

function updateStepSections(row: HTMLElement): void {
  const select = row.querySelector<HTMLSelectElement>(DashboardStudio.stepKindSelector);
  const kind = select?.value || DashboardStudio.kindHarness;
  for (const section of row.querySelectorAll<HTMLElement>(DashboardStudio.stepSectionSelector))
    section.hidden = section.dataset.stepSection !== kind;
}

function renderAfterPills(row: HTMLElement, allKeys: readonly string[]): void {
  const container = row.querySelector<HTMLElement>(DashboardStudio.afterPillsSelector);
  const afterInput = row.querySelector<HTMLInputElement>(DashboardStudio.afterInputSelector);
  if (!container || !afterInput) return;
  const ownKey = stepKeyValue(row);
  const selected = new Set(parseAfterList(afterInput.value));
  const candidates = allKeys.filter((key) => key !== ownKey);
  container.replaceChildren(...candidates.map((key) => createPill(key, selected.has(key))));
}

function createPill(key: string, active: boolean): HTMLButtonElement {
  const button = document.createElement(DashboardStudio.buttonTag);
  button.type = DashboardStudio.buttonType;
  button.className = DashboardStudio.pillClass;
  button.setAttribute(DashboardStudio.dataAfterStep, key);
  button.setAttribute(
    DashboardStudio.pressedAttr,
    active ? DashboardStudio.trueValue : DashboardStudio.falseValue,
  );
  button.textContent = key;
  return button;
}

function toggleAfterPill(fieldset: HTMLElement, event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const pill = target.closest<HTMLElement>(DashboardStudio.afterToggleSelector);
  const stepKey = pill?.dataset.afterStep;
  const row = pill?.closest<HTMLElement>(DashboardBrowser.rowSelector);
  const afterInput = row?.querySelector<HTMLInputElement>(DashboardStudio.afterInputSelector);
  if (!stepKey || !afterInput) return;
  const current = parseAfterList(afterInput.value);
  const updated = current.includes(stepKey)
    ? current.filter((item) => item !== stepKey)
    : [...current, stepKey];
  afterInput.value = updated.join(DashboardStudio.commaJoin);
  afterInput.dispatchEvent(new Event(DashboardBrowser.inputEvent, { bubbles: true }));
  const form = fieldset.closest<HTMLFormElement>(DashboardBrowser.formSelector);
  if (form) refreshStudio(form);
}

function parseAfterList(raw: string): string[] {
  return raw
    .split(DashboardControlValues.comma)
    .map((entry) => entry.trim())
    .filter(Boolean);
}
