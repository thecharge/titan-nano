import {
  AuthSettings,
  DashboardSettings,
  ProjectSettings,
  SdkSettings,
  ServerSettings,
  TextSymbol,
} from "@titan/constants";
import { type Identity, ProjectContextIdSchema } from "@titan/types";

function browserRequest(request: Request): boolean {
  const path = new URL(request.url).pathname;
  return (
    path === DashboardSettings.root ||
    path === DashboardSettings.path ||
    path.startsWith(DashboardSettings.operationPrefix)
  );
}

function contextCookies(request: Request): string[] {
  return (request.headers.get(AuthSettings.cookie) ?? TextSymbol.Empty)
    .split(AuthSettings.separator)
    .map((part) => part.trim())
    .filter((part) => part.startsWith(ProjectSettings.contextCookie + AuthSettings.equals));
}

export function projectContext(request: Request, identity: Identity): string {
  const url = new URL(request.url);
  const selected =
    url.pathname === ServerSettings.mcpPath
      ? url.searchParams.getAll(ProjectSettings.contextQuery)
      : [];
  if (selected.length > 1) return ProjectContextIdSchema.parse(TextSymbol.Empty);
  const query = selected.length ? ProjectContextIdSchema.parse(selected[0]) : null;
  const header = request.headers.get(ProjectSettings.contextHeader);
  if (query !== null && header !== null && query !== header)
    return ProjectContextIdSchema.parse(TextSymbol.Empty);
  if (query !== null) return query;
  if (header !== null) return ProjectContextIdSchema.parse(header);
  const cookies = contextCookies(request);
  if (cookies.length > 1) return ProjectContextIdSchema.parse(TextSymbol.Empty);
  if (cookies.length === 1)
    return ProjectContextIdSchema.parse(
      cookies[0]?.slice(ProjectSettings.contextCookie.length + AuthSettings.equals.length),
    );
  return ProjectContextIdSchema.parse(
    browserRequest(request) ? crypto.randomUUID() : identity.contextId,
  );
}

export function saveProjectContext(request: Request, identity: Identity, response: Response): void {
  if (
    !browserRequest(request) ||
    request.headers.has(ProjectSettings.contextHeader) ||
    contextCookies(request).length
  )
    return;
  const secure =
    new URL(request.url).protocol === SdkSettings.secureProtocol
      ? ProjectSettings.secureCookie
      : TextSymbol.Empty;
  response.headers.append(
    AuthSettings.cookieHeader,
    ProjectSettings.contextCookie +
      AuthSettings.equals +
      identity.contextId +
      ProjectSettings.cookieAttributes +
      secure,
  );
}
