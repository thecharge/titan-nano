import { dirname } from "node:path";
import { workspaceRoot } from "./commands.ts";

export function containerCommand(engine: string) {
  return Bun.spawn({
    cmd: [process.execPath, "run", "container", "test-db-start", "--dry-run"],
    cwd: workspaceRoot,
    env: { PATH: dirname(process.execPath), TITAN_CONTAINER_ENGINE: engine },
    stdout: "pipe",
    stderr: "pipe",
    timeout: 5000,
    killSignal: "SIGTERM",
  });
}

export const containerPlanCases = [
  { engine: "docker", action: "build", verb: "build" },
  { engine: "podman", action: "build", verb: "build" },
  { engine: "docker", action: "test-db-start", verb: "run" },
  { engine: "podman", action: "test-db-start", verb: "run" },
  { engine: "docker", action: "test-db-stop", verb: "stop" },
  { engine: "podman", action: "test-db-stop", verb: "stop" },
  { engine: "docker", action: "test-db-remove", verb: "rm" },
  { engine: "podman", action: "test-db-remove", verb: "rm" },
  { engine: "docker", action: "status", verb: "ps" },
  { engine: "podman", action: "status", verb: "ps" },
];

export const containerEngineCases = [
  { engine: "docker", allowed: true },
  { engine: "podman", allowed: true },
  { engine: "docker --privileged", allowed: false },
  { engine: "/tmp/untrusted-engine", allowed: false },
];

export const containerActionCases = [
  { action: "test-db-start", allowed: true },
  { action: "test-db-remove", allowed: true },
  { action: "system prune -af", allowed: false },
  { action: "rm --force production", allowed: false },
];
