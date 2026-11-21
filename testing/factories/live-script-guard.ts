import { ptr, toArrayBuffer } from "bun:ffi";
import { strict as assert } from "node:assert";
import { link, readFile, realpath, rename, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { LiveScriptGuard as Guard } from "@titan/constants";
import { withLiveScriptGuard } from "@titan/process";
import { withTemporaryDirectory } from "@titan/test-framework/files";

const capture = { exit_code: 0, stdout: Buffer.alloc(0), stderr: Buffer.alloc(0) };

async function save(path: string, replacement: string, mode: string) {
  if (mode === "rename") {
    await writeFile(replacement, "updated");
    await rename(replacement, path);
  } else {
    await writeFile(path, "updated");
  }
}

export function liveScriptGuard(mode: string) {
  return withTemporaryDirectory(async (root) => {
    const directory = await realpath(root);
    const path = join(directory, "candidate");
    const other = join(directory, "other");
    await writeFile(path, "original");
    let observed = "";
    const changed = mode === "rename" || mode === "in-place";
    try {
      await withLiveScriptGuard(
        [path],
        AbortSignal.timeout(3000),
        async () => {},
        async () => {
          observed = await readFile(path, "utf8");
          if (mode === "disjoint") await writeFile(other, "updated");
          if (changed) await save(path, other, mode);
          return capture;
        },
      );
      return observed;
    } finally {
      assert.equal(observed, "original");
      assert.equal(await readFile(path, "utf8"), changed ? "updated" : "original");
      if (mode === "disjoint") assert.equal(await readFile(other, "utf8"), "updated");
    }
  });
}

function notification(mode: string) {
  if (mode === "short-inotify" || mode === "short-fanotify") return Buffer.alloc(1);
  if (mode === "nameless") return Buffer.alloc(16);
  if (mode === "lost-inotify") {
    const event = Buffer.alloc(16);
    event.writeUInt32LE(Guard.InotifyLost, 4);
    return event;
  }
  if (!["fanotify", "bad-fanotify", "bad-name"].includes(mode)) return null;
  const event = Buffer.alloc(52);
  event.writeUInt32LE(event.length);
  event[4] = mode === "bad-fanotify" ? 0 : 3;
  event.writeUInt16LE(24, 6);
  event[24] = 2;
  event.writeUInt16LE(mode === "bad-name" ? 20 : 28, 26);
  event.write("other", 44);
  return event;
}

function resourceKernel(mode: string, lostLease: () => boolean) {
  const errno = new Int32Array(1);
  const address = ptr(errno);
  const event = notification(mode);
  const fan = ["fanotify", "short-fanotify", "bad-fanotify", "bad-name"].includes(mode);
  let reads = 0;
  let initialized = 0;
  let closed = 0;
  return {
    symbols: {
      inotify_init1() {
        errno[0] = 24;
        return fan || mode === "exhausted" ? -1 : ++initialized;
      },
      inotify_add_watch: () => (mode === "mark" ? -1 : 1),
      fanotify_init: () => (mode === "exhausted" ? -1 : ++initialized),
      fanotify_mark: () => 0,
      fcntl(_descriptor: unknown, command: unknown) {
        if (command === Guard.SetSignal && mode === "signal") return -1;
        if (command === Guard.SetLease && mode === "lease") return -1;
        if (command === Guard.GetLease && lostLease()) return Guard.Unlock;
        return Guard.ReadLease;
      },
      read(_descriptor: unknown, target: unknown) {
        reads++;
        if (event && reads === 1) {
          const address = target as Parameters<typeof toArrayBuffer>[0];
          event.copy(Buffer.from(toArrayBuffer(address, 0, event.length)));
          return BigInt(event.length);
        }
        if (mode === "end") return 0n;
        errno[0] = Guard.Again;
        if (mode === "read-error") errno[0] = 5;
        if (mode === "busy" || (mode === "interrupted" && reads === 1))
          errno[0] = Guard.Interrupted;
        return -1n;
      },
      close() {
        closed++;
        return 0;
      },
      __errno_location: () => address,
    },
    close() {
      assert.equal(closed, initialized);
      if (mode === "busy") assert.equal(reads, Guard.MaxBatches);
    },
  };
}

async function resourcePath(root: string, mode: string) {
  const directory = await realpath(root);
  const path = join(directory, "candidate");
  await writeFile(path, "original");
  if (mode === "hard-link") await link(path, join(directory, "hard"));
  if (mode !== "symlink") return path;
  const alias = join(directory, "alias");
  await symlink(directory, alias);
  return join(alias, "candidate");
}

export function liveScriptGuardResources(mode: string) {
  return withTemporaryDirectory(async (root) => {
    const path = await resourcePath(root, mode);
    const controller = new AbortController();
    let started = false;
    try {
      await withLiveScriptGuard(
        mode === "empty" ? [] : [path],
        controller.signal,
        async () => {},
        async (guarded) => {
          started = true;
          if (mode === "abort") controller.abort();
          if (mode === "lost-lease") await Bun.sleep(Guard.PollMs * 4);
          guarded.throwIfAborted();
          return capture;
        },
        () => resourceKernel(mode, () => mode === "lost-lease" && started),
      );
      return started;
    } catch (error) {
      if (mode === "exhausted") {
        assert.ok(error instanceof Error);
        assert.match(error.message, /\(24, 24\)/);
      }
      throw error;
    } finally {
      assert.equal(
        started,
        ["interrupted", "fanotify", "nameless", "abort", "lost-lease"].includes(mode),
      );
    }
  });
}
