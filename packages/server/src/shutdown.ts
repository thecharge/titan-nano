import { ServerMessages } from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import type { Database, ServerStop } from "@titan/types";

export async function stopLocal(
  server: ServerStop,
  telemetry: Telemetry,
  database: Database,
): Promise<void> {
  const errors: unknown[] = [];
  for (const close of [
    () => server.stop(true),
    () => telemetry.shutdown(),
    () => database.close(),
  ]) {
    try {
      await close();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length > 0) throw new AggregateError(errors, ServerMessages.shutdownFailed);
}
