export const SupportedLocale = {
  en: "en",
  de: "de",
  ar: "ar",
} as const;
export const SupportedLocales = [
  SupportedLocale.en,
  SupportedLocale.de,
  SupportedLocale.ar,
] as const;

export const LocaleDirection = {
  ltr: "ltr",
  rtl: "rtl",
} as const;

export const LocaleKey = {
  dashboardTitle: "dashboard.title",
  workReady: "work.ready",
  accessDenied: "access.denied",
  proofRequired: "proof.required",
} as const;

export const CliCallSettings = {
  command: "call",
  emptyJson: "{}",
  jsonIndent: 2,
  minArgs: 3,
  maxArgs: 4,
} as const;

export const OpenCodeVersionPolicy = {
  minMajor: 0,
  maxMajor: 1,
  pattern: /^(\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z.-]+)?$/,
} as const;
