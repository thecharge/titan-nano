import { writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { LeaseProof } from "@titan/constants";
import { LeaseProofMessages } from "@titan/messages";
import { LeaseImplementationSchema } from "@titan/types";

export async function buildLeaseCheck(directory: string, root: string, source: string) {
  const entrypoint = resolve(root, LeaseProof.source);
  const result = await Bun.build({
    entrypoints: [entrypoint],
    target: LeaseProof.target,
    plugins: [
      {
        name: LeaseProof.function,
        setup(builder) {
          builder.onLoad({ filter: /[/\\]lease\.ts$/ }, () => ({
            contents: source,
            loader: LeaseProof.loader,
          }));
        },
      },
    ],
  });
  const output = result.outputs[0];
  if (!result.success || !output || result.outputs.length !== 1)
    throw new Error(LeaseProofMessages.buildFailed);
  const file = join(directory, LeaseProof.module);
  await writeFile(file, new Uint8Array(await output.arrayBuffer()));
  return LeaseImplementationSchema.parse(await import(pathToFileURL(file).href)).acceptLease;
}
