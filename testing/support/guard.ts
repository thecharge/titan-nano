import { spyOn } from "bun:test";

const originalFetch = globalThis.fetch;
const loopbackHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

spyOn(globalThis, "fetch").mockImplementation(
  Object.assign(
    (...args: Parameters<typeof fetch>) => {
      const [input, options] = args;
      const url = new URL(input instanceof Request ? input.url : input.toString());
      if (!loopbackHosts.has(url.hostname)) {
        throw new Error("Tests cannot call external HTTP services. Use a local mock server.");
      }
      return originalFetch(input, options);
    },
    { preconnect: originalFetch.preconnect },
  ),
);
