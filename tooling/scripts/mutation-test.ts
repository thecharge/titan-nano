import { MutationRun } from "@titan/constants";

async function failedByAssertion(group: readonly string[]): Promise<boolean> {
  const child = Bun.spawn([process.execPath, MutationRun.test, ...group], {
    stdout: MutationRun.pipe,
    stderr: MutationRun.pipe,
  });
  const err = await new Response(child.stderr).text();
  const out = await new Response(child.stdout).text();
  const code = await child.exited;
  return code !== 0 && (out + err).includes(MutationRun.assertionMarker);
}

const groups = process.argv
  .slice(2)
  .join(MutationRun.space)
  .split(MutationRun.separator)
  .map((group) => group.trim().split(MutationRun.space));
let killed = false;
for (const group of groups) {
  if (killed) continue;
  killed = await failedByAssertion(group);
}
if (!killed) {
  console.log(MutationRun.ignored);
}
process.exitCode = killed ? MutationRun.killExit : 0;
