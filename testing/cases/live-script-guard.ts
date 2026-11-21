import { ErrorCode } from "@titan/constants";
import { negative, positive } from "@titan/test-factories";

const conflict = { code: ErrorCode.FileConflict };

export const liveScriptGuardCases = {
  positive: [
    positive("reads the live candidate under its lease", ["read"], "original"),
    positive("allows a disjoint save during a guarded read", ["disjoint"], "original"),
  ],
  negative: [
    negative("rejects an in-place save and preserves the new bytes", ["in-place"], conflict),
    negative("rejects a rename save and preserves the new bytes", ["rename"], conflict),
  ],
};

export const liveScriptGuardResourceCases = {
  positive: [
    positive("retries one interrupted notification read", ["interrupted"], true),
    positive("accepts a disjoint fanotify event", ["fanotify"], true),
    positive("ignores a nameless notification without a loss flag", ["nameless"], true),
  ],
  negative: [
    negative("rejects exhausted notification resources", ["exhausted"], conflict),
    negative("rejects a failed directory watch", ["mark"], conflict),
    negative("rejects an unexpected read error", ["read-error"], conflict),
    negative("rejects an empty notification read", ["end"], conflict),
    negative("bounds repeated interruptions", ["busy"], conflict),
    negative("rejects a truncated inotify header", ["short-inotify"], conflict),
    negative("rejects inotify overflow", ["lost-inotify"], conflict),
    negative("rejects a truncated fanotify header", ["short-fanotify"], conflict),
    negative("rejects invalid fanotify metadata", ["bad-fanotify"], conflict),
    negative("rejects invalid fanotify names", ["bad-name"], conflict),
    negative("rejects a failed lease signal setup", ["signal"], conflict),
    negative("rejects a failed read lease", ["lease"], conflict),
    negative("rejects a lost read lease during execution", ["lost-lease"], conflict),
    negative("rejects a hard-linked candidate", ["hard-link"], conflict),
    negative("rejects a symlink in the candidate directory path", ["symlink"], conflict),
    negative("rejects an empty guarded scope", ["empty"], conflict),
    negative("propagates a caller abort during execution", ["abort"], { name: "AbortError" }),
  ],
};
