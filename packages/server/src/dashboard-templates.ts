import { CatalogError } from "@titan/catalog";
import { Authoring, CatalogKind, ErrorCode, OperationName } from "@titan/constants";
import { dashboardTemplateForm, dashboardTemplateResult } from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  CatalogResultSchema,
  type Identity,
  type OperationDefinition,
  TemplateRenderResultSchema,
  type TemplateValues,
  TemplateValueTextSchema,
} from "@titan/types";
import { invoke } from "./registry.ts";

export async function templateSubmit(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  if (new Set([...form.keys()]).size !== [...form].length) throw new Error(ErrorCode.invalid);
  const get = registry.find((entry) => entry.name === OperationName.get);
  const render = registry.find((entry) => entry.name === Authoring.render);
  if (!get || !render) throw new Error(ErrorCode.missing);
  const record = CatalogResultSchema.parse(
    await invoke(
      get,
      identity,
      {
        id: form.get(Authoring.id),
        revision: Number(form.get(Authoring.revision)),
      },
      telemetry,
    ),
  ).result;
  if (record.content.kind !== CatalogKind.template)
    throw new CatalogError(ErrorCode.missing, ErrorCode.missing);
  const values: TemplateValues = {};
  for (const [name, raw] of form) {
    if (name === Authoring.id || name === Authoring.revision) continue;
    if (!name.startsWith(Authoring.fieldPrefix)) throw new Error(ErrorCode.invalid);
    const value = TemplateValueTextSchema.parse(raw);
    const key = name.slice(Authoring.fieldPrefix.length);
    const type = record.content.fields.find((field) => field.key === key)?.type;
    if (value === Authoring.empty && type !== Authoring.string) continue;
    values[key] =
      type === Authoring.number
        ? Number(value)
        : type === Authoring.boolean
          ? booleanValue(value)
          : value;
  }
  const result = TemplateRenderResultSchema.parse(
    await invoke(render, identity, { id: record.id, revision: record.revision, values }, telemetry),
  ).result;
  return (
    dashboardTemplateResult(JSON.stringify(result)) + dashboardTemplateForm(JSON.stringify(record))
  );
}

function booleanValue(value: string): boolean {
  if (value !== Authoring.true && value !== Authoring.false) throw new Error(ErrorCode.invalid);
  return value === Authoring.true;
}
