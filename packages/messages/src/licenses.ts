import { LicensePolicy } from "@titan/constants";
export const LicenseMessages = {
  arguments: "Use no arguments, --write, or --help. Unknown arguments are refused.",
  usage:
    "bun run check:licenses: check retained runtime notices and installed package terms.\nbun run licenses:write: rebuild runtime notices, then check all installed package terms.\nUnresolved terms or missing texts return a failed result. Writing notices does not approve their terms.",
  checked: "Dependency license policy and retained texts checked.",
  missingText: "missing license text",
  staleReview: "saved review does not match the installed package",
  staleException: "development tool exception does not match an installed development package",
  productException: "development tool exception names a package that ships in the product",
  missing:
    "A required dependency is missing. Run the pinned frozen installation before checking licenses.",
  limit: "The dependency license scan exceeded its limit.",
  stale:
    "Third-party notices are stale. Run bun run licenses:write, inspect the changes, and check again.",
  header:
    "Third-party dependency notices\n\nThis file records the installed runtime dependency graph.\nLine endings and trailing spaces are normalized.\nEach component keeps its own terms. Absence of a policy finding does not prove\nfull legal compliance. External harnesses, runtimes, database images, operating\nsystem packages, fonts, and model services require separate checks.\n",
};
export function licenseRefusal(name: string, version: string, license: string): string {
  return `${name}@${version}: license requires review (${license || "missing"}).`;
}
export function licenseSection(name: string, version: string, license: string): string {
  return `${name} ${version}\nDeclared license: ${license || "missing"}\n`;
}

export function licenseMissing(name: string): string {
  return `${LicenseMessages.missing} ${name}`;
}
export function licenseKey(name: string, version: string): string {
  return `${name}@${version}`;
}
export function licenseLock(digest: string): string {
  return `\nLock SHA256: ${digest}\n`;
}
export function licenseText(file: string, text: string): string {
  return `\n${file}\n\n${text.replace(LicensePolicy.lineEndings, LicensePolicy.newline).replace(LicensePolicy.trailingSpaces, LicensePolicy.empty)}`;
}

export function licenseReviewText(source: string, terms: string, conditions: string): string {
  return `\nSource: ${source}\nTerms: ${terms}\nUse: ${conditions}\n`;
}
