import { containerEngine, containerEnvironment } from "@titan/config";
import { ContainerSettings, ContainerWords, Text } from "@titan/constants";
import { ContainerMessages } from "@titan/messages";
import { ContainerActionSchema, type ContainerEngine } from "@titan/types";
import { containerPlan } from "./container-plan.ts";

async function execute(command: readonly string[]): Promise<string> {
  const child = Bun.spawn([...command], {
    env: containerEnvironment(),
    stdout: ContainerSettings.pipe,
    stderr: ContainerSettings.pipe,
    timeout: ContainerSettings.timeout,
  });
  const errors = boundedOutput(child.stderr).catch(() => {
    child.kill();
    return Text.empty;
  });
  try {
    const output = await boundedOutput(child.stdout);
    await errors;
    if ((await child.exited) !== 0) throw new Error(ContainerMessages.failed);
    return output.trim();
  } finally {
    if (child.exitCode === null) child.kill();
    await child.exited;
  }
}

async function boundedOutput(stream: ReadableStream<Uint8Array>): Promise<string> {
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for await (const chunk of stream) {
    bytes += chunk.byteLength;
    if (bytes > ContainerSettings.outputBytes) throw new Error(ContainerMessages.outputLimit);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString();
}

async function owned(engine: ContainerEngine, volume: boolean): Promise<void> {
  const args = volume ? [ContainerWords.volume, ContainerWords.inspect] : [ContainerWords.inspect];
  const format = volume ? ContainerSettings.volumeLabelFormat : ContainerSettings.labelFormat;
  const name = volume ? ContainerSettings.volume : ContainerSettings.container;
  const label = await execute([engine, ...args, ContainerWords.format, format, name]);
  if (label !== ContainerSettings.labelValue) throw new Error(ContainerMessages.foreign);
}

async function waitForDatabase(engine: ContainerEngine): Promise<void> {
  for (let attempt = 0; attempt < ContainerSettings.readinessAttempts; attempt++) {
    const health = await execute([
      engine,
      ContainerWords.inspect,
      ContainerWords.format,
      ContainerSettings.healthFormat,
      ContainerSettings.container,
    ]);
    if (health === ContainerSettings.healthy) return;
    if (health === ContainerSettings.unhealthy) throw new Error(ContainerMessages.failed);
    await Bun.sleep(ContainerSettings.readinessIntervalMs);
  }
  throw new Error(ContainerMessages.failed);
}

async function main(): Promise<void> {
  const engine = containerEngine();
  const action = ContainerActionSchema.parse(Bun.argv[2]);
  const plan = containerPlan(engine, action);
  if (Bun.argv.includes(ContainerSettings.dryRun)) {
    console.log(JSON.stringify(plan));
    return;
  }
  if (action === ContainerSettings.build) await checkBuildFiles();
  if (action === ContainerSettings.start) {
    await execute([engine, ...ContainerSettings.volumeArguments]);
    await owned(engine, true);
  }
  if (action === ContainerSettings.stop || action === ContainerSettings.remove)
    await owned(engine, false);
  const result = await execute(plan);
  if (action === ContainerSettings.start) await waitForDatabase(engine);
  console.log(result);
  if (action === ContainerSettings.remove) {
    await owned(engine, true);
    await execute([engine, ContainerWords.volume, ContainerWords.rm, ContainerSettings.volume]);
  }
}

async function checkBuildFiles(): Promise<void> {
  for (const file of ContainerWords.buildFiles)
    if (!(await Bun.file(file).exists())) throw new Error(ContainerMessages.missingArtifact);
}

try {
  await main();
} catch {
  console.error(ContainerMessages.failed);
  process.exitCode = 1;
}
