import { ServerSettings, Support, SupportPatterns } from "@titan/constants";
import { SupportMessages, supportBody } from "@titan/messages";
import { SupportDraftSchema, SupportInputSchema } from "@titan/types";
export function prepareSupport(input: unknown) {
  const request = SupportInputSchema.parse(input);
  if (request.kind === Support.kinds[2])
    return SupportDraftSchema.parse({
      kind: request.kind,
      title: Support.empty,
      body: Support.empty,
      url: Support.securityUrl,
      redactions: 0,
      published: false,
      warning: SupportMessages.security,
    });
  let redactions = 0;
  const mask = (text: string): string => {
    let result = text;
    for (const pattern of SupportPatterns)
      result = result.replace(pattern, () => {
        redactions++;
        return Support.mask;
      });
    return result;
  };
  const title = mask(request.title);
  const body = supportBody(
    ServerSettings.version,
    request.platform,
    mask(request.harness),
    mask(request.details),
  );
  const url = new URL(Support.issueUrl);
  url.searchParams.set(Support.titleKey, title);
  url.searchParams.set(Support.bodyKey, body);
  return SupportDraftSchema.parse({
    kind: request.kind,
    title,
    body,
    url: url.href,
    redactions,
    published: false,
    warning: SupportMessages.warning,
  });
}
