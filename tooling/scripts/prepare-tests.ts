import { verificationDatabaseSchema, verificationDatabaseUrl } from "@titan/config";
import { DeliveryDatabase, DeliverySettings } from "@titan/constants";
import { DeliveryMessages } from "@titan/messages";

const administrator = new Bun.SQL(DeliveryDatabase.administrator);
const schema = verificationDatabaseSchema();
const database = new Bun.SQL(verificationDatabaseUrl(schema));
try {
  if (!Bun.which(DeliverySettings.chrome) || !Bun.which(DeliverySettings.node))
    throw new Error(DeliveryMessages.unavailable);
  await administrator.unsafe(DeliveryDatabase.prepare);
  if (schema !== undefined) await database.unsafe(DeliveryDatabase.createSchema + schema);
  await database.unsafe(DeliverySettings.databaseQuery);
  console.log(DeliveryMessages.prerequisites);
} catch {
  console.error(DeliveryMessages.unavailable);
  process.exitCode = 1;
} finally {
  await database.close();
  await administrator.close();
}
