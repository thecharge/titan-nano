export const StreamProbe = {
  evaluate: "-e",
  fileVariable: "TITAN_PROBE_FILE",
  ignore: "ignore",
  killedCode: -1,
  timeoutMilliseconds: 2000,
  sources: {
    map: 'import { mapCapped } from "@titan/streams";\nconst r = await mapCapped([1, 2, 3], 2, async (v) => v * 2);\nprocess.exit(JSON.stringify(r) === "[2,4,6]" ? 0 : 1);',
    response:
      'import { readResponseBytes } from "@titan/streams";\nconst b = await readResponseBytes(new Response("abc"), 8);\nprocess.exit(b.byteLength === 3 ? 0 : 1);',
    file: 'import { readFileBytes } from "@titan/streams";\nconst b = await readFileBytes(process.env.TITAN_PROBE_FILE, 8);\nprocess.exit(b.byteLength === 3 ? 0 : 1);',
    emptyFile:
      'import { readFileBytes } from "@titan/streams";\nconst b = await readFileBytes(process.env.TITAN_PROBE_FILE, 8);\nprocess.exit(b.byteLength === 0 ? 0 : 1);',
    abort:
      'import { readResponseBytes } from "@titan/streams";\nconst c = new AbortController();\nconst s = new ReadableStream({ pull() { return new Promise(() => {}); } });\nsetTimeout(() => c.abort(), 20);\ntry { await readResponseBytes(new Response(s), 8, c.signal); process.exit(1); } catch { process.exit(0); }',
    failure:
      'import { mapCapped } from "@titan/streams";\nlet n = 0;\ntry { await mapCapped([1, 2, 3, 4], 1, async () => { n++; throw new Error("x"); }); } catch {}\nprocess.exit(n === 1 ? 0 : 1);',
    validate:
      'import { mapCapped } from "@titan/streams";\nconst bad = [0, -1, 1.5, Number.NaN, 99999];\nlet ok = 0;\nfor (const c of bad) { try { await mapCapped([1], c, async (v) => v); } catch (e) { if (e instanceof RangeError) ok++; } }\nprocess.exit(ok === bad.length ? 0 : 1);',
  },
} as const;
