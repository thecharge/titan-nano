import { CatalogError } from "@titan/catalog";
import {
  AuthSettings,
  DashboardSettings,
  ErrorCode,
  SdkSettings,
  ServerSettings,
  TextSymbol,
} from "@titan/constants";
import { AuthMessages, accountCookie, accountLogin, dashboardPage } from "@titan/messages";
import { AccountTokenFormSchema } from "@titan/types";
import type { RequestAccess } from "./auth.ts";

export async function sessionResponse(
  request: Request,
  access: RequestAccess,
): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== AuthSettings.loginPath && url.pathname !== AuthSettings.logoutPath)
    return null;
  if (url.pathname === AuthSettings.loginPath && request.method === ServerSettings.get)
    return loginPage();
  if (request.method !== ServerSettings.post)
    return new Response(null, {
      status: ServerSettings.methodDenied,
      headers: { [ServerSettings.allow]: ServerSettings.post },
    });
  if (
    request.headers.get(ServerSettings.origin) !== url.origin ||
    request.headers.get(DashboardSettings.contentType)?.split(DashboardSettings.separator)[0] !==
      DashboardSettings.form
  )
    throw new CatalogError(ErrorCode.denied, AuthMessages.denied);
  if (url.pathname === AuthSettings.logoutPath) return signedIn(TextSymbol.Empty, 0, url);
  try {
    const form = await request.formData();
    if ([...form].length !== 1) return loginPage(true);
    const { token } = AccountTokenFormSchema.parse(Object.fromEntries(form));
    const proof = await access.signIn(token);
    return signedIn(token, Math.max(0, Math.floor((proof.expiresAt - Date.now()) / 1000)), url);
  } catch {
    return loginPage(true);
  }
}

function signedIn(token: string, seconds: number, url: URL): Response {
  return new Response(null, {
    status: AuthSettings.redirect,
    headers: {
      [AuthSettings.cookieHeader]: accountCookie(
        token,
        seconds,
        url.protocol === SdkSettings.secureProtocol,
      ),
      [AuthSettings.location]: token ? DashboardSettings.path : AuthSettings.loginPath,
      [DashboardSettings.cache]: DashboardSettings.noStore,
    },
  });
}

function loginPage(failed = false): Response {
  return new Response(
    dashboardPage(
      AuthMessages.login,
      TextSymbol.Empty,
      accountLogin(failed),
      TextSymbol.Empty,
      TextSymbol.Empty,
    ),
    {
      status: failed ? ServerSettings.denied : ServerSettings.success,
      headers: {
        [DashboardSettings.contentType]: DashboardSettings.html,
        [DashboardSettings.cache]: DashboardSettings.noStore,
        [DashboardSettings.csp]: DashboardSettings.policy,
      },
    },
  );
}
