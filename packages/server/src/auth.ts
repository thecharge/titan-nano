import { type Catalog, CatalogError } from "@titan/catalog";
import { AuthMode, AuthSettings, ErrorCode, TextSymbol } from "@titan/constants";
import { AuthMessages } from "@titan/messages";
import {
  AccessUpdateSchema,
  type Identity,
  type JwtPolicy,
  JwtPolicySchema,
  TokenClaimsSchema,
  type VerifiedSubject,
} from "@titan/types";
import { createLocalJWKSet, jwtVerify } from "jose";
import { projectContext } from "./project-context.ts";

export class RequestAccess {
  constructor(
    private readonly catalog: Catalog,
    private readonly local: Identity,
  ) {}

  async resolve(request: Request): Promise<Identity> {
    const identity = await this.authenticate(request);
    await this.catalog.checkAccess(identity);
    return {
      ...identity,
      contextId: projectContext(request, identity),
    };
  }

  private async authenticate(request: Request): Promise<Identity> {
    const state = await this.catalog.access.effective(this.local.workspaceId);
    if (state.policy.mode === AuthMode.local)
      return {
        ...this.local,
        requestAccess: { mode: AuthMode.local, revision: state.revision },
      };
    const token = requestToken(request);
    const verified = await verifyAccountToken(state.policy, token);
    const identity = await this.catalog.people.resolve(this.local.workspaceId, {
      issuer: verified.issuer,
      subject: verified.subject,
    });
    return {
      ...identity,
      requestAccess: { mode: AuthMode.jwt, revision: state.revision, ...verified },
    };
  }

  async check(request: Request, identity: Identity): Promise<void> {
    const current = await this.resolve(request);
    if (current.identityId !== identity.identityId) deny();
  }

  async signIn(token: string): Promise<VerifiedSubject> {
    const state = await this.catalog.access.effective(this.local.workspaceId);
    if (state.policy.mode !== AuthMode.jwt) return deny();
    const verified = await verifyAccountToken(state.policy, token);
    await this.catalog.people.resolve(this.local.workspaceId, {
      issuer: verified.issuer,
      subject: verified.subject,
    });
    return verified;
  }
}

export async function verifyAccountToken(
  input: JwtPolicy,
  token: string,
): Promise<VerifiedSubject> {
  try {
    const policy = JwtPolicySchema.parse(input);
    if (!token.length || token.length > AuthSettings.tokenBytes) return deny();
    const verified = await jwtVerify(token, createLocalJWKSet({ keys: policy.keys }), {
      algorithms: [...AuthSettings.algorithms],
      issuer: policy.issuer,
      audience: policy.audience,
      requiredClaims: [...AuthSettings.claims],
      maxTokenAge: policy.maximumAgeSeconds,
      clockTolerance: AuthSettings.clockTolerance,
    });
    const claims = TokenClaimsSchema.parse(verified.payload);
    const expiresAt = Math.min(claims.exp, claims.iat + policy.maximumAgeSeconds) * 1000;
    if (expiresAt <= Date.now()) return deny();
    return { issuer: claims.iss, subject: claims.sub, expiresAt };
  } catch {
    return deny();
  }
}

function requestToken(request: Request): string {
  const authorization = request.headers.get(AuthSettings.authorization);
  if (authorization !== null) {
    if (!AuthSettings.bearerPattern.test(authorization)) return deny();
    return authorization.slice(AuthSettings.bearer.length);
  }
  const cookies = (request.headers.get(AuthSettings.cookie) ?? TextSymbol.Empty)
    .split(AuthSettings.separator)
    .map((part) => part.trim())
    .filter((part) => part.startsWith(AuthSettings.cookieName + AuthSettings.equals));
  if (cookies.length !== 1) return deny();
  return cookies[0]?.slice(AuthSettings.cookieName.length + AuthSettings.equals.length) ?? deny();
}

export async function changeAccess(catalog: Catalog, identity: Identity, input: unknown) {
  const request = AccessUpdateSchema.parse(input);
  const proof =
    request.policy.mode === AuthMode.jwt
      ? await verifyAccountToken(request.policy, request.proofToken ?? TextSymbol.Empty)
      : undefined;
  return catalog.access.update(identity, request, proof);
}

function deny(): never {
  throw new CatalogError(ErrorCode.denied, AuthMessages.denied);
}
