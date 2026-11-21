import { dlopen, FFIType, ptr, read } from "bun:ffi";
import { constants } from "node:fs";
import { type FileHandle, lstat, open, realpath } from "node:fs/promises";
import { basename, dirname } from "node:path";
import {
  ErrorCode,
  FileEncoding,
  LiveScriptGuard as Guard,
  TextSymbol,
  WorkspaceFileLinks,
} from "@titan/constants";
import { OperationalError } from "@titan/errors";
import { liveCandidateConflict, watchErrorPath } from "@titan/messages";
import type { CommandCapture, DirectoryFilter, DirectoryObserver } from "@titan/types";

function openLinux() {
  return dlopen(Guard.Libc, {
    inotify_init1: { args: [FFIType.i32], returns: FFIType.i32 },
    inotify_add_watch: { args: [FFIType.i32, FFIType.ptr, FFIType.u32], returns: FFIType.i32 },
    fanotify_init: { args: [FFIType.u32, FFIType.u32], returns: FFIType.i32 },
    fanotify_mark: {
      args: [FFIType.i32, FFIType.u32, FFIType.u64, FFIType.i32, FFIType.ptr],
      returns: FFIType.i32,
    },
    fcntl: { args: [FFIType.i32, FFIType.i32, FFIType.i32], returns: FFIType.i32 },
    read: { args: [FFIType.i32, FFIType.ptr, FFIType.u64], returns: FFIType.i64 },
    close: { args: [FFIType.i32], returns: FFIType.i32 },
    __errno_location: { args: [], returns: FFIType.ptr },
  });
}

function guardKernel(
  symbols: {
    [Name in keyof ReturnType<typeof openLinux>[typeof Guard.Symbols]]: (
      ...args: Parameters<ReturnType<typeof openLinux>[typeof Guard.Symbols][Name]>
    ) => ReturnType<ReturnType<typeof openLinux>[typeof Guard.Symbols][Name]>;
  },
  close: () => void,
) {
  return { symbols, close };
}

function kernel() {
  const library = openLinux();
  return guardKernel(library.symbols, library.close);
}

function conflict(path: string): OperationalError {
  return new OperationalError(ErrorCode.FileConflict, liveCandidateConflict(path));
}

function directories(paths: readonly string[]): Map<string, Set<string>> {
  const entries = new Map<string, Set<string>>();
  for (const path of paths) {
    let child = path;
    for (let parent = dirname(child); parent !== child; parent = dirname(child)) {
      const names = entries.get(parent) ?? new Set<string>();
      names.add(basename(child));
      entries.set(parent, names);
      child = parent;
    }
  }
  return entries;
}

function errno(linux: ReturnType<typeof guardKernel>[typeof Guard.Symbols]): number {
  const address = linux.__errno_location();
  return address === null ? 0 : read.i32(address, 0);
}

function watch(
  linux: ReturnType<typeof guardKernel>[typeof Guard.Symbols],
  path: string,
  includes: DirectoryFilter,
) {
  let fd = linux.inotify_init1(Guard.NotifyFlags);
  const fan = fd < 0;
  const inotifyError = fan ? errno(linux) : 0;
  if (fan) fd = linux.fanotify_init(Guard.FanotifyFlags, 0);
  if (fd < 0) throw conflict(watchErrorPath(path, inotifyError, errno(linux)));
  const name = Buffer.from(`${path}${Guard.Terminator}`);
  const marked = fan
    ? linux.fanotify_mark(
        fd,
        Guard.FanotifyMark,
        Guard.FanotifyMask,
        Guard.CurrentDirectory,
        ptr(name),
      )
    : linux.inotify_add_watch(fd, ptr(name), Guard.InotifyMask);
  if (marked < 0) {
    const error = conflict(watchErrorPath(path, errno(linux)));
    linux.close(fd);
    throw error;
  }
  return { fd, fan, includes, path };
}

function eventName(buffer: Buffer, offset: number, end: number): string {
  const terminator = buffer.indexOf(0, offset);
  return terminator >= offset && terminator < end
    ? buffer.toString(FileEncoding.Utf8, offset, terminator)
    : TextSymbol.Empty;
}

function inotifyEvent(
  buffer: Buffer,
  sizes: number,
  offset: number,
  entry: ReturnType<typeof watch>,
) {
  if (offset + 16 > sizes) throw conflict(entry.path);
  const mask = buffer.readUInt32LE(offset + 4);
  const end = offset + 16 + buffer.readUInt32LE(offset + 12);
  if (end > sizes || mask & Guard.InotifyLost) throw conflict(entry.path);
  if (entry.includes(eventName(buffer, offset + 16, end), Boolean(mask & Guard.InotifyDirectory)))
    throw conflict(entry.path);
  return end;
}

function fanotifyEvent(
  buffer: Buffer,
  sizes: number,
  offset: number,
  entry: ReturnType<typeof watch>,
) {
  if (offset + 24 > sizes) throw conflict(entry.path);
  const end = offset + buffer.readUInt32LE(offset);
  const info = offset + buffer.readUInt16LE(offset + 6);
  const mask = buffer.readBigUInt64LE(offset + 8);
  if (
    end > sizes ||
    info !== offset + 24 ||
    buffer[offset + 4] !== 3 ||
    mask & Guard.FanotifyLost ||
    info + 21 > end ||
    buffer[info] !== 2
  )
    throw conflict(entry.path);
  const name = info + 20 + buffer.readUInt32LE(info + 12);
  const infoEnd = info + buffer.readUInt16LE(info + 2);
  if (
    name >= infoEnd ||
    infoEnd > end ||
    entry.includes(eventName(buffer, name, infoEnd), Boolean(mask & Guard.FanotifyDirectory))
  )
    throw conflict(entry.path);
  return end;
}

function drain(
  linux: ReturnType<typeof guardKernel>[typeof Guard.Symbols],
  buffer: Buffer,
  entry: ReturnType<typeof watch>,
) {
  for (let batch = 0; batch < Guard.MaxBatches; batch++) {
    const size = Number(linux.read(entry.fd, ptr(buffer), BigInt(buffer.length)));
    if (size < 0) {
      const error = errno(linux);
      if (error === Guard.Again) return;
      if (error === Guard.Interrupted) continue;
      throw conflict(entry.path);
    }
    if (size === 0) throw conflict(entry.path);
    for (let offset = 0; offset < size; )
      offset = entry.fan
        ? fanotifyEvent(buffer, size, offset, entry)
        : inotifyEvent(buffer, size, offset, entry);
  }
  throw conflict(entry.path);
}

async function lease(linux: ReturnType<typeof guardKernel>[typeof Guard.Symbols], path: string) {
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat({ bigint: true });
    if (!stat.isFile() || stat.nlink !== BigInt(WorkspaceFileLinks)) throw conflict(path);
    if (linux.fcntl(handle.fd, Guard.SetSignal, Guard.UrgentSignal) < 0) throw conflict(path);
    if (linux.fcntl(handle.fd, Guard.SetLease, Guard.ReadLease) < 0) throw conflict(path);
    return { path, handle, stat };
  } catch (error) {
    await handle.close();
    throw error;
  }
}

async function verifyIdentity(entry: Awaited<ReturnType<typeof lease>>) {
  const current = await lstat(entry.path, { bigint: true });
  const held = await entry.handle.stat({ bigint: true });
  if (current.ino !== held.ino || current.dev !== held.dev || held.ctimeNs !== entry.stat.ctimeNs)
    throw conflict(entry.path);
}

function release(linux: ReturnType<typeof guardKernel>[typeof Guard.Symbols], handle: FileHandle) {
  linux.fcntl(handle.fd, Guard.SetLease, Guard.Unlock);
}

export async function withLiveScriptGuard(
  paths: readonly string[],
  signal: AbortSignal,
  verify: (watchDirectory?: DirectoryObserver) => Promise<readonly string[]> | Promise<void>,
  execute: (guarded: AbortSignal) => Promise<CommandCapture>,
  openKernel: typeof kernel = kernel,
): Promise<CommandCapture> {
  if (process.platform !== Guard.Linux || !paths.length)
    throw conflict(paths[0] ?? TextSymbol.Empty);
  const library = openKernel();
  const linux = library.symbols;
  const leases: Awaited<ReturnType<typeof lease>>[] = [];
  const watches: ReturnType<typeof watch>[] = [];
  const buffer = Buffer.alloc(Guard.EventBytes);
  const controller = new AbortController();
  const guarded = AbortSignal.any([signal, controller.signal]);
  const poll = () => {
    try {
      for (const entry of leases)
        if (linux.fcntl(entry.handle.fd, Guard.GetLease, 0) !== Guard.ReadLease)
          throw conflict(entry.path);
      for (const entry of watches) drain(linux, buffer, entry);
    } catch (error) {
      for (const entry of leases) release(linux, entry.handle);
      controller.abort(error);
    }
    guarded.throwIfAborted();
  };
  const timer = setInterval(() => {
    if (!guarded.aborted) {
      try {
        poll();
      } catch {
        clearInterval(timer);
      }
    }
  }, Guard.PollMs);
  try {
    const filters = new Map<string, DirectoryFilter>();
    const watchDirectory = (path: string, includes: DirectoryFilter) => {
      if (!filters.has(path)) {
        watches.push(
          watch(linux, path, (name, directory) => filters.get(path)?.(name, directory) ?? false),
        );
      }
      filters.set(path, includes);
      poll();
    };
    for (const [path, names] of [...directories(paths)].sort(([a], [b]) => a.length - b.length)) {
      if ((await realpath(path)) !== path) throw conflict(path);
      watchDirectory(path, (name) => names.has(name));
    }
    const files = await verify(watchDirectory);
    for (const path of new Set(files ?? paths)) {
      leases.push(await lease(linux, path));
      poll();
    }
    for (const entry of leases) await verifyIdentity(entry);
    await verify();
    poll();
    const result = await execute(guarded);
    for (const entry of leases) await verifyIdentity(entry);
    await verify();
    poll();
    return result;
  } finally {
    clearInterval(timer);
    for (const entry of leases) release(linux, entry.handle);
    for (const entry of watches) linux.close(entry.fd);
    library.close();
    for (const entry of leases) await entry.handle.close();
  }
}
