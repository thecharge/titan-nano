import {
  AuthMode,
  AuthOperations,
  AuthSettings,
  DashboardSettings,
  ErrorCode,
  PeopleOperations,
  SdkSettings,
  TextSymbol,
} from "@titan/constants";
import { accessEditor, accessHistory, accountCookie } from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  AccessDashboardFormSchema,
  AccessHistoryResultSchema,
  AccessResultSchema,
  type Identity,
  type OperationDefinition,
  PersonResultSchema,
} from "@titan/types";
import { verifyAccountToken } from "./auth.ts";
import { invoke } from "./registry.ts";

export async function accessPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const state = AccessResultSchema.parse(
    await invoke(find(registry, AuthOperations.read), identity, {}, telemetry),
  ).result;
  const history = AccessHistoryResultSchema.parse(
    await invoke(find(registry, AuthOperations.history), identity, {}, telemetry),
  ).result;
  const jwt = state.policy.mode === AuthMode.jwt ? state.policy : null;
  return (
    accessEditor(
      state.revision,
      state.policy.mode,
      jwt?.issuer ?? TextSymbol.Empty,
      jwt?.audience ?? TextSymbol.Empty,
      JSON.stringify(jwt?.keys ?? [], null, DashboardSettings.indent),
      jwt?.maximumAgeSeconds ?? AuthSettings.maximumAge,
    ) +
    history
      .map((entry) =>
        accessHistory(entry.revision, JSON.stringify(entry.policy, null, DashboardSettings.indent)),
      )
      .join(TextSymbol.Empty)
  );
}

export async function accessSubmit(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  origin: URL,
) {
  if (new Set(form.keys()).size !== [...form].length) throw new Error(ErrorCode.invalid);
  const parsed = AccessDashboardFormSchema.parse(Object.fromEntries(form));
  const policy =
    parsed.mode === AuthMode.local
      ? { mode: AuthMode.local }
      : {
          mode: AuthMode.jwt,
          issuer: parsed.issuer,
          audience: parsed.audience,
          maximumAgeSeconds: parsed.maximumAgeSeconds,
          keys: JSON.parse(parsed.keys),
        };
  const saved = AccessResultSchema.parse(
    await invoke(
      find(registry, AuthOperations.update),
      identity,
      {
        policy,
        expectedRevision: parsed.expectedRevision,
        requestKey: parsed.requestKey,
        ...(parsed.proofToken ? { proofToken: parsed.proofToken } : {}),
      },
      telemetry,
    ),
  ).result;
  if (saved.policy.mode === AuthMode.local)
    return {
      destination: AuthSettings.href,
      cookie: accountCookie(TextSymbol.Empty, 0, origin.protocol === SdkSettings.secureProtocol),
    };
  const proof = await verifyAccountToken(saved.policy, parsed.proofToken);
  const me = PersonResultSchema.parse(
    await invoke(find(registry, PeopleOperations.me), identity, {}, telemetry),
  ).result;
  const currentAccount = me.bindings.some(
    (binding) => binding.issuer === proof.issuer && binding.subject === proof.subject,
  );
  return {
    destination: currentAccount ? AuthSettings.href : AuthSettings.loginPath,
    cookie: accountCookie(
      currentAccount ? parsed.proofToken : TextSymbol.Empty,
      currentAccount ? Math.max(0, Math.floor((proof.expiresAt - Date.now()) / 1000)) : 0,
      origin.protocol === SdkSettings.secureProtocol,
    ),
  };
}

function find(registry: readonly OperationDefinition[], name: string): OperationDefinition {
  const operation = registry.find((entry) => entry.name === name);
  if (!operation) throw new Error(ErrorCode.missing);
  return operation;
}
