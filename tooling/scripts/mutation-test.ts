import { MutationRun } from "@titan/constants";

const child = Bun.spawn([process.execPath, MutationRun.test, ...process.argv.slice(2)], {
  stdout: MutationRun.pipe,
  stderr: MutationRun.pipe,
});
const err = await new Response(child.stderr).text();
const out = await new Response(child.stdout).text();
const code = await child.exited;
const assertion = (out + err).includes(MutationRun.assertionMarker);
if (code !== 0 && !assertion) {
  console.log(MutationRun.ignored);
}
process.exitCode = code !== 0 && assertion ? MutationRun.killExit : 0;
