import { Component, DashboardBrowser } from "@titan/constants";

export function componentControls(form: HTMLFormElement): void {
  const source = form.querySelector<HTMLElement>(Component.sourceSelector);
  if (!source) return;
  source.addEventListener(DashboardBrowser.inputEvent, (event) => {
    if (event.target instanceof HTMLElement && event.target.matches(Component.sourceField))
      writeConnection(form, event.target.dataset.componentPart === Component.typeField);
  });
  refreshConnection(form);
}
export function refreshConnection(form: HTMLFormElement): void {
  const source = form.querySelector<HTMLElement>(Component.sourceSelector);
  const value = source?.querySelector<HTMLTextAreaElement>(Component.sourceValue);
  if (!source || !value) return;
  const connection = JSON.parse(value.value);
  for (const control of source.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >(Component.sourceField)) {
    const key = control.dataset.componentPart ?? Component.blank;
    control.value =
      key === Component.argsField
        ? connection.args.join(Component.separator)
        : String(connection[key]);
    const visible = fieldVisible(connection.type, key);
    control.disabled = !visible;
    if (control.parentElement) control.parentElement.hidden = !visible;
  }
}
function writeConnection(form: HTMLFormElement, changedType: boolean): void {
  const source = form.querySelector<HTMLElement>(Component.sourceSelector);
  const value = source?.querySelector<HTMLTextAreaElement>(Component.sourceValue);
  if (!source || !value) return;
  const connection = Object.fromEntries(
    [
      ...source.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
        Component.sourceField,
      ),
    ].map((control) => {
      const key = control.dataset.componentPart ?? Component.blank;
      return [
        key,
        key === Component.argsField
          ? control.value.split(Component.separator).filter(Boolean)
          : key === Component.timeoutField || key === Component.concurrencyField
            ? Number(control.value)
            : control.value,
      ];
    }),
  );
  if (changedType) clearUnusedFields(connection);

  value.value = JSON.stringify(connection);
  refreshConnection(form);
  value.dispatchEvent(new Event(DashboardBrowser.inputEvent, { bubbles: true }));
}

function clearUnusedFields(connection: ReturnType<typeof Object.fromEntries>): void {
  for (const key of [
    ...Component.httpFields,
    ...Component.stdioFields,
    ...Component.scriptFields,
  ]) {
    if (!fieldVisible(String(connection[Component.typeField]), key))
      connection[key] = key === Component.argsField ? [] : Component.blank;
  }
}

function fieldVisible(type: string, key: string): boolean {
  const fields: readonly string[] =
    type === Component.api || type === Component.mcpHttp
      ? Component.httpFields
      : type === Component.mcpStdio
        ? Component.stdioFields
        : Component.scriptFields;
  return (Component.commonFields as readonly string[]).includes(key) || fields.includes(key);
}
