import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { OfflinePostgres, ProcessIo, ProcessSignal } from "@titan/constants";
import { PostgresMessage } from "@titan/messages";
import type { DaemonProcess } from "@titan/types";

async function ready(server: DaemonProcess): Promise<void> {
  for (let attempt = 0; attempt < OfflinePostgres.ReadinessAttempts; attempt++) {
    if (server.exitCode !== null) break;
    const probe = Bun.spawn(
      [
        OfflinePostgres.Probe,
        OfflinePostgres.HostFlag,
        OfflinePostgres.Host,
        OfflinePostgres.PortFlag,
        OfflinePostgres.Port,
      ],
      {
        stdout: ProcessIo.Ignore,
        stderr: ProcessIo.Ignore,
        timeout: OfflinePostgres.CommandMilliseconds,
      },
    );
    if ((await probe.exited) === 0) return;
    await Bun.sleep(OfflinePostgres.ProbeDelayMilliseconds);
  }
  throw new Error(PostgresMessage.FixtureReadiness);
}

export async function startOfflinePostgres() {
  const directory = await mkdtemp(OfflinePostgres.Directory);
  const data = join(directory, OfflinePostgres.Data);
  const socket = join(directory, OfflinePostgres.Socket);
  await mkdir(socket);
  const initialize = Bun.spawn(
    [
      OfflinePostgres.Init,
      OfflinePostgres.DataFlag,
      data,
      OfflinePostgres.UserFlag,
      OfflinePostgres.User,
      ...OfflinePostgres.InitArguments,
    ],
    {
      stdout: ProcessIo.Ignore,
      stderr: ProcessIo.Inherit,
      timeout: OfflinePostgres.InitializationSeconds * 1000,
    },
  );
  if ((await initialize.exited) !== 0) {
    await rm(directory, { recursive: true, force: true });
    throw new Error(PostgresMessage.FixtureInitialization);
  }
  const server = Bun.spawn(
    [
      OfflinePostgres.Server,
      OfflinePostgres.DataFlag,
      data,
      OfflinePostgres.SocketFlag,
      socket,
      OfflinePostgres.HostFlag,
      OfflinePostgres.Host,
      OfflinePostgres.PortFlag,
      OfflinePostgres.Port,
      ...OfflinePostgres.ServerArguments,
    ],
    { stdin: ProcessIo.Ignore, stdout: ProcessIo.Ignore, stderr: ProcessIo.Ignore },
  );
  const close = async () => {
    const timer = setTimeout(
      () => server.kill(ProcessSignal.Kill),
      OfflinePostgres.CloseMilliseconds,
    );
    try {
      server.kill(ProcessSignal.Terminate);
      await server.exited;
      await rm(directory, { recursive: true, force: true });
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    await ready(server);
    return { close };
  } catch (error) {
    await close();
    throw error;
  }
}
