import { LocaleDirection, LocaleKey, SupportedLocale } from "@titan/constants";

export const LocaleMessages = {
  unknownLocale: "This locale is not supported without fallback.",
  missingKey: "The requested locale message key is missing.",
  uncheckedOpenCodeVersion:
    "This OpenCode version is not in the checked compatibility range. Use a checked version.",
  cliCallUsage: "Use call <origin> <operation> [json-input] to call a Titan operation.",
  cliCallFailed: "The Titan operation call failed.",
} as const;

const CatalogEn: Record<string, string> = {
  [LocaleKey.dashboardTitle]: "Titan Workspace",
  [LocaleKey.workReady]: "Work is ready for review.",
  [LocaleKey.accessDenied]: "You do not have access to this item.",
  [LocaleKey.proofRequired]: "Current proof is required before publication.",
};

const CatalogDe: Record<string, string> = {
  [LocaleKey.dashboardTitle]: "Titan Workspace Administration Expanded View",
  [LocaleKey.workReady]: "Work item is completely ready for thorough human review.",
  [LocaleKey.accessDenied]: "You do not currently have permission to read this workspace entry.",
  [LocaleKey.proofRequired]: "Current verified evidence is required before public release.",
};

const CatalogAr: Record<string, string> = {
  [LocaleKey.dashboardTitle]: "Titan Workspace RTL",
  [LocaleKey.workReady]: "Work ready RTL",
  [LocaleKey.accessDenied]: "Access denied RTL",
  [LocaleKey.proofRequired]: "Proof required RTL",
};

const LocaleCatalogs: Record<string, Record<string, string>> = {
  [SupportedLocale.en]: CatalogEn,
  [SupportedLocale.de]: CatalogDe,
  [SupportedLocale.ar]: CatalogAr,
};

export function resolveLocale(locale: string, allowFallback: boolean) {
  const normalized = locale.trim().toLowerCase();
  const known = normalized in LocaleCatalogs;
  if (!known && !allowFallback) throw new RangeError(LocaleMessages.unknownLocale);
  const effective = known ? normalized : SupportedLocale.en;
  return {
    locale: effective,
    direction: effective === SupportedLocale.ar ? LocaleDirection.rtl : LocaleDirection.ltr,
    fallbackUsed: !known,
  };
}

export function formatLocaleMessage(locale: string, key: string, allowFallback = false) {
  const resolved = resolveLocale(locale, allowFallback);
  const table = LocaleCatalogs[resolved.locale] ?? CatalogEn;
  const text = table[key];
  if (text === undefined) throw new RangeError(LocaleMessages.missingKey);
  return {
    locale: resolved.locale,
    direction: resolved.direction,
    fallbackUsed: resolved.fallbackUsed,
    text,
  };
}
