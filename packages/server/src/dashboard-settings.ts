import {
  DashboardSettings,
  ErrorCode,
  FeatureControl,
  FeatureFields,
  OperationName,
  TextSymbol,
} from "@titan/constants";
import {
  featureField,
  hiddenSetting,
  SettingsMessages,
  settingField,
  settingLabel,
  settingsHistoryRow,
  settingsPanel,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  type Identity,
  type OperationDefinition,
  SettingsChangeResultSchema,
  SettingsDashboardFormSchema,
  SettingsHistoryResultSchema,
  SettingsReadResultSchema,
} from "@titan/types";
import { invoke } from "./registry.ts";

export async function settingsPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  search: string = TextSymbol.Empty,
  draft?: unknown,
): Promise<string> {
  const state = SettingsReadResultSchema.parse(
    await invoke(find(registry, OperationName.settingsRead), identity, {}, telemetry),
  ).result;
  const history = SettingsHistoryResultSchema.parse(
    await invoke(find(registry, OperationName.settingsHistory), identity, {}, telemetry),
  ).result;
  const preview = draft === undefined ? undefined : SettingsChangeResultSchema.parse(draft).result;
  const values = preview?.values ?? state.values;
  const fields = state.controls
    .filter((control) => settingLabel(control.key).toLowerCase().includes(search.toLowerCase()))
    .map((control) =>
      settingField(
        control.key,
        values[control.key],
        control.minimum,
        control.maximum,
        control.default,
        state.values[control.key],
      ),
    )
    .join(TextSymbol.Empty);
  const hidden = state.controls
    .filter((control) => !settingLabel(control.key).toLowerCase().includes(search.toLowerCase()))
    .map((control) => hiddenSetting(control.key, values[control.key]))
    .join(TextSymbol.Empty);
  const rows = history
    .map((row) =>
      settingsHistoryRow(
        row.revision,
        row.authorId,
        row.time,
        JSON.stringify(row.values, null, DashboardSettings.indent),
      ),
    )
    .join(TextSymbol.Empty);
  return settingsPanel(
    preview?.revision ?? state.revision,
    fields +
      hidden +
      Object.values(FeatureFields)
        .map((key) => featureField(key, values[key], state.values[key]))
        .join(TextSymbol.Empty),
    rows,
    preview ? SettingsMessages.previewed : SettingsMessages.secretNotice,
    search,
  );
}

export async function settingsSubmit(
  form: FormData,
  name: string,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
) {
  if ([...new Set(form.keys())].length !== [...form].length) throw new Error(ErrorCode.invalid);
  const parsed = SettingsDashboardFormSchema.parse(Object.fromEntries(form));
  const values = {
    ...Object.fromEntries(
      Object.values(FeatureFields)
        .filter((key) => parsed[key] !== undefined)
        .map((key) => [key, parsed[key] === FeatureControl.on]),
    ),
    dashboardPageSize: parsed.dashboardPageSize,
    eventPollMs: parsed.eventPollMs,
    eventMaxStreams: parsed.eventMaxStreams,
    requestLimit: parsed.requestLimit,
    requestWindowMs: parsed.requestWindowMs,
  };
  const input =
    name === OperationName.settingsPreview
      ? { expectedRevision: parsed.expectedRevision, values }
      : { expectedRevision: parsed.expectedRevision, requestKey: parsed.requestKey, values };
  return invoke(find(registry, name), identity, input, telemetry);
}

function find(registry: readonly OperationDefinition[], name: string): OperationDefinition {
  const operation = registry.find((entry) => entry.name === name);
  if (!operation) throw new Error(ErrorCode.missing);
  return operation;
}
