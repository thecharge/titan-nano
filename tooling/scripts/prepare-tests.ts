import { DeliverySettings } from "@titan/constants";
import { DeliveryMessages } from "@titan/messages";

const database = new Bun.SQL(DeliverySettings.database);
try {
  if (!Bun.which(DeliverySettings.chrome) || !Bun.which(DeliverySettings.node))
    throw new Error(DeliveryMessages.unavailable);
  await database.unsafe(DeliverySettings.databaseQuery);
  console.log(DeliveryMessages.prerequisites);
} catch {
  console.error(DeliveryMessages.unavailable);
  process.exitCode = 1;
} finally {
  await database.close();
}
