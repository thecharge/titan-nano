# Measure dashboard editing cost

Run the browser resource checks from the repository root:

```bash
bun test testing/e2e/server/dashboard-performance.test.ts
```

The checks start an isolated Titan server and use PostgreSQL. Chrome opens skill and workflow editors at wide and narrow widths. Each case sends 60 input changes. Two cases use normal drafts. Two paste oversized source text to check that live previews stop without losing editable source.

The renderer permits one active diagram and one waiting diagram. A newer waiting preview replaces the older waiting preview. JSON highlighting and content previews run after a short input delay. Large source text keeps its plain editor without expensive highlighting or a live diagram.

```mermaid
flowchart LR
  input[Repeated input] --> delay[Wait for an editing pause]
  delay --> size[Check preview size]
  size -->|Within limit| render[Render with a bounded queue]
  size -->|Too large| source[Keep the plain source editor]
```

Reports are saved under `.titan-delivery/performance`. Each records Chrome version, platform, elapsed time, browser task time, retained JavaScript heap growth, DOM node growth, and page overflow. The DOM is the browser's page tree. Retained heap is measured after garbage collection. It does not measure peak memory, total browser memory, or server memory.

Read a saved report from a Bun script:

```typescript
const report = await Bun.file(".titan-delivery/performance/dashboard-workflow-false.json").json();
console.log(report.taskSeconds, report.retainedHeapBytes, report.overflow);
```

The first regression limits are provisional engineering budgets, not measured product targets. Each case permits less than 3 seconds of browser task time and 32 MiB retained heap growth. It permits fewer than 1000 additional DOM nodes. A diagram preview contains at most one final SVG. The SVG is the rendered diagram. Wide and narrow pages must have no horizontal overflow.

These checks do not qualify complete v2 performance. Server CPU and memory, long sessions, large workspaces, concurrent users, sustained stream load, cold loading, and declared platform runs remain open. The browser comes from the current host and is not a pinned cross-host baseline.

## Test results

Producer: `dashboard-performance`.

- skill, oversized=false, width=1440: browser task 0.018 s, retained heap growth 130376 bytes, DOM growth -36, elapsed 288.4 ms. Chrome 156.0.8078.47 on linux.
- workflow, oversized=false, width=390: browser task 0.147 s, retained heap growth 6066408 bytes, DOM growth 170, elapsed 373.2 ms. Chrome 156.0.8078.47 on linux.
- skill, oversized=true, width=390: browser task 0.027 s, retained heap growth 63312 bytes, DOM growth -123, elapsed 296.7 ms. Chrome 156.0.8078.47 on linux.
- workflow, oversized=true, width=1440: browser task 0.052 s, retained heap growth 84548 bytes, DOM growth -114, elapsed 316.9 ms. Chrome 156.0.8078.47 on linux.

Runtime: Bun 1.4.5.

Input SHA-256: `ceb954385632bb0d8aca2d9e582ed3ed0cb0aad36b71a37dc85e92e5a68dd758`.

This output remains staged. The complete documentation gate has not passed.
