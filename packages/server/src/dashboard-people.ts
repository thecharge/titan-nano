import {
  DashboardSettings,
  ErrorCode,
  PeopleOperations,
  PeopleSettings,
  TextSymbol,
} from "@titan/constants";
import { peopleEditor, peoplePanel, peopleRow, personHistory } from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  type Identity,
  type OperationDefinition,
  PeopleResultSchema,
  type Person,
  PersonDashboardFormSchema,
  PersonResultSchema,
} from "@titan/types";
import { invoke } from "./registry.ts";

export async function peoplePage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  id?: string,
  after?: string,
): Promise<string> {
  const me = PersonResultSchema.parse(
    await invoke(find(registry, PeopleOperations.me), identity, {}, telemetry),
  ).result;
  const people = PeopleResultSchema.parse(
    await invoke(find(registry, PeopleOperations.list), identity, { after }, telemetry),
  ).result;
  const last = people.at(-1);
  const rows = people
    .map((person) =>
      peopleRow(person.identityId, person.name, person.role, person.active, person.revision),
    )
    .join(TextSymbol.Empty);
  if (!id) return peoplePanel(me.name, me.role, rows, last?.identityId, peopleEditor());
  const selected = PersonResultSchema.parse(
    await invoke(find(registry, PeopleOperations.read), identity, { identityId: id }, telemetry),
  ).result;
  const history = PeopleResultSchema.parse(
    await invoke(find(registry, PeopleOperations.history), identity, { identityId: id }, telemetry),
  ).result;
  return peoplePanel(
    me.name,
    me.role,
    rows,
    last?.identityId,
    editPerson(selected) +
      history
        .map((person) =>
          personHistory(
            person.name,
            person.role,
            person.active,
            person.revision,
            JSON.stringify(person.bindings, null, DashboardSettings.indent),
          ),
        )
        .join(TextSymbol.Empty),
  );
}

export async function peopleSubmit(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  if (new Set(form.keys()).size !== [...form].length) throw new Error(ErrorCode.invalid);
  const parsed = PersonDashboardFormSchema.parse(Object.fromEntries(form));
  const { bindings, active, ...fields } = parsed;
  const person = PersonResultSchema.parse(
    await invoke(
      find(registry, PeopleOperations.update),
      identity,
      { ...fields, active: active === PeopleSettings.active, bindings: JSON.parse(bindings) },
      telemetry,
    ),
  ).result;
  return PeopleSettings.href + PeopleSettings.selected + person.identityId;
}

function find(registry: readonly OperationDefinition[], name: string): OperationDefinition {
  const operation = registry.find((entry) => entry.name === name);
  if (!operation) throw new Error(ErrorCode.missing);
  return operation;
}

function editPerson(person: Person) {
  return peopleEditor(
    person.identityId,
    person.name,
    person.revision,
    person.role,
    person.active,
    JSON.stringify(person.bindings, null, DashboardSettings.indent),
  );
}
