import { Development } from "@titan/constants";
import { runPlainCheck } from "./check-plain.ts";

process.exitCode = await runPlainCheck([
  Development.Specs,
  Development.Docs,
  Development.CodexSkills,
  Development.PluginCommands,
]);
