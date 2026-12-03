import { Development, Newline } from "@titan/constants";
import { pendingScenarios } from "@titan/messages";
import { checkSpecifications } from "./check-specs.ts";

const code = await checkSpecifications();
if (code !== 0) process.exit(code);
const map =
  (await Bun.file(Development.AcceptanceMap).text()) +
  Newline +
  (await Bun.file(Development.RepairAcceptanceMap).text()) +
  Newline +
  (await Bun.file(Development.V2AcceptanceMap).text());
const pending = map
  .split(Newline)
  .filter((line) => line.endsWith(Development.PendingSuffix)).length;
console.log(pendingScenarios(pending));
if (process.argv.includes(Development.ReleaseFlag) && pending) process.exit(1);
