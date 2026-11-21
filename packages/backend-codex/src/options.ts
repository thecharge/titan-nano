import { isDeepStrictEqual } from "node:util";
import type { CodexOptions, ThreadOptions } from "@openai/codex-sdk";
import {
  CodexDisabledFeatures,
  CodexPolicy,
  NativeWritePolicy,
  Newline,
  PathPart,
  RequestLimit,
  SchemaKind,
} from "@titan/constants";
import { nativeWriteRole, RequestTurnMessage } from "@titan/messages";
import type {
  AgentSpec,
  BackendLaunch,
  NativeToolBinding,
  NativeToolEnvironmentFactory,
} from "@titan/types";
import { AgentRequestSchema, ObjectSchema } from "@titan/types";
import { codexNativeTools } from "./native-tools.ts";

export function codexRequestTurnSchema(spec: AgentSpec) {
  if (!spec.role.split(Newline).includes(RequestTurnMessage.Role)) return undefined;
  const properties = ObjectSchema.safeParse(spec.output_schema?.properties);
  if (!properties.success) return undefined;
  const result = ObjectSchema.safeParse(properties.data.result);
  if (!result.success || !Array.isArray(result.data.anyOf)) return undefined;
  if (
    result.data.anyOf.length !== 2 ||
    !isDeepStrictEqual(result.data.anyOf[1], { type: SchemaKind.Null })
  )
    return undefined;
  const items = AgentRequestSchema.toJSONSchema();
  const requests = { type: SchemaKind.Array, maxItems: RequestLimit.PerRun, items };
  if (!isDeepStrictEqual(properties.data.requests, requests)) return undefined;
  const scope = ObjectSchema.parse(items.properties?.scope);
  const fields = ObjectSchema.parse(scope.properties);
  const hashes = ObjectSchema.parse(fields.content_hashes);
  const entryProperties = { key: hashes.propertyNames, hash: hashes.additionalProperties };
  const content_hashes = {
    type: SchemaKind.Array,
    maxItems: RequestLimit.ScopeEntries,
    items: {
      type: SchemaKind.Object,
      properties: entryProperties,
      required: Object.keys(entryProperties),
      additionalProperties: false,
    },
  };
  const wireScope = { ...scope, properties: { ...fields, content_hashes } };
  const wireItems = { ...items, properties: { ...items.properties, scope: wireScope } };
  return {
    ...spec.output_schema,
    properties: { ...properties.data, requests: { ...requests, items: wireItems } },
  };
}

export function codexThreadOptions(spec: AgentSpec): ThreadOptions {
  return {
    workingDirectory: spec.cwd,
    skipGitRepoCheck: true,
    ...(!spec.file_scope
      ? { sandboxMode: spec.writable ? CodexPolicy.WorkspaceWrite : CodexPolicy.ReadOnly }
      : {}),
    approvalPolicy: CodexPolicy.NeverApprove,
    networkAccessEnabled: false,
    webSearchMode: CodexPolicy.Disabled,
    ...(spec.model ? { model: spec.model } : {}),
  };
}

export function codexClientOptions(
  spec: AgentSpec,
  launch: BackendLaunch,
  binding?: NativeToolBinding,
  environment?: NativeToolEnvironmentFactory,
  files: readonly string[] = [],
): CodexOptions {
  const native = binding ? codexNativeTools(binding, environment) : undefined;
  const config = {
    developer_instructions:
      spec.writable && spec.file_scope && binding ? nativeWriteRole(spec.role) : spec.role,
    web_search: CodexPolicy.Disabled,
    features: CodexDisabledFeatures,
    ...(native ? { mcp_servers: native.servers } : {}),
  };
  return {
    ignoreUserConfig: true,
    config,
    ...(spec.file_scope ? { configOverrides: scopedPermissions(files) } : {}),
    ...(native ? { env: native.environment } : {}),
    ...(launch.executable ? { codexPathOverride: launch.executable } : {}),
  };
}

function scopedPermissions(files: readonly string[]): string[] {
  const paths = [
    [PathPart.Current, NativeWritePolicy.Read],
    ...files.flatMap((path) => [
      [path, NativeWritePolicy.Write],
      ...NativeWritePolicy.Metadata.map((name) => [
        path + PathPart.Separator + name,
        NativeWritePolicy.Write,
      ]),
    ]),
  ];
  const entries = paths
    .map(
      ([path, access]) =>
        JSON.stringify(path) + NativeWritePolicy.Assignment + JSON.stringify(access),
    )
    .join(NativeWritePolicy.Separator);
  return [
    NativeWritePolicy.Default,
    NativeWritePolicy.Filesystem +
      NativeWritePolicy.Open +
      JSON.stringify(NativeWritePolicy.Root) +
      NativeWritePolicy.Assignment +
      JSON.stringify(NativeWritePolicy.Read) +
      NativeWritePolicy.Separator +
      JSON.stringify(NativeWritePolicy.Workspace) +
      NativeWritePolicy.Assignment +
      NativeWritePolicy.Open +
      entries +
      NativeWritePolicy.Close +
      NativeWritePolicy.Close,
    NativeWritePolicy.Network,
  ];
}
