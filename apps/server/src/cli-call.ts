import { aboutOrigin } from "@titan/config";
import { ApiContract, CliCallSettings, DashboardSettings, ServerSettings } from "@titan/constants";
import { LocaleMessages } from "@titan/messages";

export async function runCliCall(args: readonly string[]): Promise<unknown> {
  if (args.length < CliCallSettings.minArgs || args.length > CliCallSettings.maxArgs) {
    throw new Error(LocaleMessages.cliCallUsage);
  }
  const origin = aboutOrigin(args[1]);
  const operation = args[2];
  const rawPayload = args[3] ?? CliCallSettings.emptyJson;
  const payload: unknown = JSON.parse(rawPayload);
  const response = await fetch(new URL(ApiContract.prefix + operation, origin), {
    method: ServerSettings.post,
    headers: { [DashboardSettings.contentType]: ServerSettings.json },
    body: JSON.stringify(payload),
  });
  const body: unknown = await response.json();
  if (!response.ok) throw new Error(LocaleMessages.cliCallFailed);
  return body;
}
