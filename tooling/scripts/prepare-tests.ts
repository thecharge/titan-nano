import { verificationDatabaseSchema, verificationDatabaseUrl } from "@titan/config";
import { DeliveryDatabase, DeliverySettings } from "@titan/constants";
import { DeliveryMessages } from "@titan/messages";

const administrator = new Bun.SQL(DeliveryDatabase.administrator);
const schema = verificationDatabaseSchema();
const database = new Bun.SQL(verificationDatabaseUrl(schema));

async function statement(connection: Bun.SQL, query: string, name: string): Promise<string> {
  const rows = await connection.unsafe(query, [name]);
  return String(rows[0][DeliveryDatabase.statementColumn]);
}

async function prepareDatabase(name: string): Promise<void> {
  const found = await administrator.unsafe(DeliveryDatabase.databaseExists, [name]);
  if (found.length > 0) return;
  await administrator.unsafe(await statement(administrator, DeliveryDatabase.createDatabase, name));
  await administrator.unsafe(await statement(administrator, DeliveryDatabase.grantDatabase, name));
}

try {
  if (!Bun.which(DeliverySettings.chrome) || !Bun.which(DeliverySettings.node))
    throw new Error(DeliveryMessages.unavailable);
  await administrator.unsafe(DeliveryDatabase.prepare);
  if (schema !== undefined) await prepareDatabase(schema);
  if (schema !== undefined)
    await database.unsafe(await statement(database, DeliveryDatabase.createSchema, schema));
  await database.unsafe(DeliverySettings.databaseQuery);
  console.log(DeliveryMessages.prerequisites);
} catch {
  console.error(DeliveryMessages.unavailable);
  process.exitCode = 1;
} finally {
  await database.close();
  await administrator.close();
}
