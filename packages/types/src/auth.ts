import { AuthMode, AuthSettings, Limits } from "@titan/constants";
import { z } from "zod";
import { IdentityIssuerSchema, PersonIdsSchema, SubjectBindingSchema } from "./people.ts";

const PublicKeyFieldsSchema = z.strictObject({
  kid: z.string().min(1).max(AuthSettings.keyId),
  use: z.literal(AuthSettings.signature),
  key_ops: z.tuple([z.literal(AuthSettings.verify)]),
});
const Base64urlSchema = z.string().min(1).max(2048).regex(AuthSettings.base64urlPattern);
export const PublicSigningKeySchema = z.union([
  PublicKeyFieldsSchema.extend({
    kty: z.literal(AuthSettings.rsa),
    alg: z.literal(AuthSettings.rsaAlgorithm),
    n: Base64urlSchema,
    e: z.literal(AuthSettings.exponent),
  }).refine((key) => {
    const bytes = Buffer.from(key.n, AuthSettings.base64url);
    return (
      bytes.length >= AuthSettings.rsaBytes &&
      bytes.length <= AuthSettings.rsaMaximumBytes &&
      (bytes[0] ?? 0) >= 128 &&
      bytes.toString(AuthSettings.base64url) === key.n
    );
  }),
  PublicKeyFieldsSchema.extend({
    kty: z.literal(AuthSettings.ec),
    alg: z.literal(AuthSettings.ecAlgorithm),
    crv: z.literal(AuthSettings.curve),
    x: Base64urlSchema,
    y: Base64urlSchema,
  }).refine((key) =>
    [key.x, key.y].every((coordinate) => {
      const bytes = Buffer.from(coordinate, AuthSettings.base64url);
      return (
        bytes.length === AuthSettings.coordinateBytes &&
        bytes.toString(AuthSettings.base64url) === coordinate
      );
    }),
  ),
]);
export const JwtPolicySchema = z.strictObject({
  mode: z.literal(AuthMode.jwt),
  issuer: IdentityIssuerSchema,
  audience: z.string().trim().min(1).max(AuthSettings.audience),
  keys: z
    .array(PublicSigningKeySchema)
    .min(1)
    .max(AuthSettings.keys)
    .refine((keys) => new Set(keys.map((key) => key.kid)).size === keys.length),
  maximumAgeSeconds: z.int().min(30).max(AuthSettings.maximumAge),
});
export const AccessPolicySchema = z.union([
  z.strictObject({ mode: z.literal(AuthMode.local) }),
  JwtPolicySchema,
]);
export const AccessStateSchema = z.strictObject({
  revision: z.int().nonnegative(),
  policy: AccessPolicySchema,
  ownerSubject: SubjectBindingSchema.shape.subject.nullable(),
});
export const AccessUpdateSchema = z.strictObject({
  expectedRevision: z.int().nonnegative(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  policy: AccessPolicySchema,
  proofToken: z.string().min(1).max(AuthSettings.tokenBytes).optional(),
});
export const AccessSavedChangeSchema = AccessUpdateSchema.omit({ proofToken: true });
export const AccessRowsSchema = z.array(AccessStateSchema);
export const AccessReplayRowsSchema = z.array(AccessStateSchema.extend({ digest: z.string() }));
export const AccessResultSchema = z.strictObject({ result: AccessStateSchema });
export const AccessHistoryResultSchema = z.strictObject({
  result: AccessRowsSchema.max(Limits.page),
});
export const AccessBootstrapRowsSchema = PersonIdsSchema;
export const VerifiedSubjectSchema = SubjectBindingSchema.extend({ expiresAt: z.int().positive() });
export const RequestAccessSchema = z.union([
  z.strictObject({ mode: z.literal(AuthMode.local), revision: z.int().nonnegative() }),
  VerifiedSubjectSchema.extend({ mode: z.literal(AuthMode.jwt), revision: z.int().positive() }),
]);
export const TokenClaimsSchema = z
  .object({
    iss: IdentityIssuerSchema,
    sub: SubjectBindingSchema.shape.subject,
    iat: z.int().nonnegative(),
    exp: z.int().positive(),
  })
  .refine((claims) => claims.exp > claims.iat);
export const AccessDashboardFormSchema = z.strictObject({
  expectedRevision: z.coerce.number().int().nonnegative(),
  requestKey: AccessUpdateSchema.shape.requestKey,
  mode: z.enum(AuthMode),
  issuer: z.string().max(1024),
  audience: z.string().max(AuthSettings.audience),
  keys: z.string().min(2).max(32768),
  maximumAgeSeconds: z.coerce.number().int().min(30).max(AuthSettings.maximumAge),
  proofToken: z.string().max(AuthSettings.tokenBytes),
});
export const AccountTokenFormSchema = z.strictObject({
  token: z.string().min(1).max(AuthSettings.tokenBytes),
});
export type AccessState = z.infer<typeof AccessStateSchema>;
export type AccessPolicy = z.infer<typeof AccessPolicySchema>;
export type JwtPolicy = z.infer<typeof JwtPolicySchema>;
export type VerifiedSubject = z.infer<typeof VerifiedSubjectSchema>;
