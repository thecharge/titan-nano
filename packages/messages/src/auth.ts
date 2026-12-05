import { AuthOperations, AuthSettings } from "@titan/constants";
import { escapeDashboard } from "./html.ts";
import { highlightDashboard } from "./markdown.ts";

export const AuthMessages = {
  read: "Read the current sign-in rules.",
  update: "Change sign-in rules after checking an owner account.",
  history: "Read saved sign-in rules.",
  denied: "Sign in with an active workspace account.",
  ownerRequired: "Keep an owner who can sign in before changing access.",
  bootstrap: "The configured installation identity does not match the saved installation owner.",
  proofRequired: "Prove access to an active owner account before enabling or changing sign-in.",
  title: "Sign-in settings",
  saved: "Sign-in settings saved.",
  tokenLabel: "Account token",
  login: "Sign in",
  logout: "Sign out",
  policyLabel: "Sign-in rules",
  proofLabel: "Owner account token",
} as const;

export function accessEditor(
  revision: number,
  mode: string,
  issuer: string,
  audience: string,
  keys: string,
  age: number,
): string {
  return `<section class="panel" aria-label="${AuthMessages.title}"><h2>${AuthMessages.title}</h2><p>Local mode uses the installation owner without a login. Account mode checks a signed token and the current member record on each call. Tokens never grant their own role.</p><p>Before enabling or changing account mode, link an owner account in People and access. Enter a current token for that owner below. Titan checks it against the new rules before saving.</p><form method="post" action="/dashboard/${AuthOperations.update}"><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label for="access-mode">Sign-in mode</label><select id="access-mode" name="mode"><option value="local"${mode === "local" ? " selected" : ""}>Local owner without login</option><option value="jwt"${mode === "jwt" ? " selected" : ""}>Signed account tokens</option></select><label>Sign-in server URL<input name="issuer" type="url" value="${escapeDashboard(issuer)}"></label><label>Token audience<input name="audience" maxlength="${AuthSettings.audience}" value="${escapeDashboard(audience)}"></label><label>Maximum token age (seconds)<input name="maximumAgeSeconds" type="number" min="30" max="${AuthSettings.maximumAge}" value="${age}" required></label><label for="access-keys">Public signing keys (JSON)</label><textarea id="access-keys" name="keys" rows="8" maxlength="32768" spellcheck="false" required>${escapeDashboard(keys)}</textarea><p>Use public RS256 or ES256 signing keys. Each key needs a unique kid, use set to sig, and key_ops set to ["verify"]. Do not enter private keys.</p><label>${AuthMessages.proofLabel}<input name="proofToken" type="password" maxlength="${AuthSettings.tokenBytes}" autocomplete="off"></label><p>Titan does not save the owner token. Existing account streams close when their token expires or their access changes.</p><button>Save sign-in rules</button></form><a href="${AuthSettings.loginPath}">Sign in with another account</a><form method="post" action="${AuthSettings.logoutPath}"><button>${AuthMessages.logout}</button></form></section>`;
}

export function accessHistory(revision: number, policy: string): string {
  return `<details><summary>Saved sign-in version ${revision}</summary><pre><code>${highlightDashboard(policy, "json")}</code></pre></details>`;
}

export function accountLogin(failed = false): string {
  return `<section class="panel" aria-label="${AuthMessages.login}"><h2>${AuthMessages.login}</h2><p>Get a signed account token from the sign-in server your workspace owner has set. Titan checks the account and its current access. This page does not create an account or grant access.</p>${failed ? `<p role="alert">${AuthMessages.denied}</p>` : ""}<form method="post" action="${AuthSettings.loginPath}"><label>${AuthMessages.tokenLabel}<input name="${AuthSettings.tokenField}" type="password" maxlength="${AuthSettings.tokenBytes}" autocomplete="off" required></label><button>${AuthMessages.login}</button></form></section>`;
}

export function accountCookie(token: string, seconds: number, secure: boolean): string {
  return `${AuthSettings.cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure ? "; Secure" : ""}`;
}
