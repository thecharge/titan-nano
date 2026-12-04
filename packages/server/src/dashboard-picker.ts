import {
  DashboardAccessibility,
  DashboardBrowser,
  DashboardInteraction,
  EventSettings,
  OperationName,
  ServerSettings,
} from "@titan/constants";
import { DashboardLiveMessages, dashboardPickerChoice } from "@titan/messages";
import { CatalogListResultSchema, ListCatalogSchema } from "@titan/types/client";

export function catalogPickers(form: HTMLFormElement): void {
  let busy = false;
  form.addEventListener(DashboardAccessibility.keydown, (event) => {
    const target = event.target;
    if (
      event.key !== DashboardAccessibility.enter ||
      !(target instanceof HTMLInputElement) ||
      !target.matches(DashboardInteraction.pickerQuery)
    )
      return;
    event.preventDefault();
    target
      .closest(DashboardInteraction.pickerSelector)
      ?.querySelector<HTMLButtonElement>(DashboardInteraction.pickerSearch)
      ?.click();
  });
  form.addEventListener(DashboardBrowser.clickEvent, async (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const picker = target.closest<HTMLElement>(DashboardInteraction.pickerSelector);
    if (!picker) return;
    const choice = target.closest<HTMLElement>(DashboardInteraction.pickerChoice);
    if (choice) {
      choose(picker, choice);
      return;
    }
    if (
      !target.closest(DashboardInteraction.pickerSearch) &&
      !target.closest(DashboardInteraction.pickerNext)
    )
      return;
    if (busy) return;
    busy = true;
    try {
      await search(picker, Boolean(target.closest(DashboardInteraction.pickerNext)));
    } finally {
      busy = false;
    }
  });
}

function choose(picker: HTMLElement, choice: HTMLElement): void {
  const row = picker.closest(DashboardInteraction.rowSelector);
  const fields = row?.querySelectorAll<HTMLInputElement>(DashboardBrowser.partSelector);
  if (!fields) return;
  for (const field of fields) {
    if (field.dataset.part === picker.dataset.target)
      field.value = choice.dataset.pickerChoice ?? DashboardBrowser.empty;
    if (field.dataset.part === picker.dataset.revision)
      field.value = choice.dataset.revision ?? DashboardBrowser.empty;
  }
  const status = picker.querySelector<HTMLElement>(DashboardInteraction.pickerStatus);
  if (status) status.textContent = DashboardLiveMessages.selected;
  picker.dispatchEvent(new Event(DashboardBrowser.inputEvent, { bubbles: true }));
}

async function search(picker: HTMLElement, next: boolean): Promise<void> {
  const status = picker.querySelector<HTMLElement>(DashboardInteraction.pickerStatus);
  const results = picker.querySelector<HTMLElement>(DashboardInteraction.pickerResults);
  const query = picker.querySelector<HTMLInputElement>(DashboardInteraction.pickerQuery);
  const button = picker.querySelector<HTMLButtonElement>(DashboardInteraction.pickerNext);
  if (!status || !results || !query || !button) return;
  button.disabled = true;
  status.textContent = DashboardLiveMessages.searching;
  try {
    const input = ListCatalogSchema.parse({
      kind: picker.dataset.kind,
      search: (next ? picker.dataset.search : query.value.trim()) || null,
      after: next ? picker.dataset.after : null,
      limit: DashboardInteraction.pageSize,
    });
    const response = await fetch(ServerSettings.apiPrefix + OperationName.list, {
      method: ServerSettings.post,
      headers: { [EventSettings.contentType]: ServerSettings.json },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(DashboardInteraction.timeoutMs),
      redirect: DashboardInteraction.redirect,
    });
    if (!response.ok) throw new Error(DashboardLiveMessages.pickerFailed);
    const page = CatalogListResultSchema.parse(await response.json()).result;
    results.innerHTML = page
      .map((item) => dashboardPickerChoice(item.id, item.revision, item.content.title))
      .join(DashboardBrowser.empty);
    picker.dataset.after = page.at(-1)?.id ?? DashboardBrowser.empty;
    picker.dataset.search = input.search ?? DashboardBrowser.empty;
    status.textContent = page.length
      ? DashboardLiveMessages.pickerReady
      : DashboardLiveMessages.pickerEmpty;
    button.disabled = page.length < DashboardInteraction.pageSize;
  } catch {
    results.replaceChildren();
    status.textContent = DashboardLiveMessages.pickerFailed;
  }
}
