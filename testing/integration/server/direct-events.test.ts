import { expect, test } from "bun:test";
import { directlyCancelledEvents, stoppedEventWait } from "../../factories/direct-events.ts";

test.each(["cancel", "abort"])("releases streams at a settled timer boundary: %s", async (mode) => {
  expect(await stoppedEventWait(mode)).toEqual({ first: 200, second: 200, stopped: 1 });
});

test.each(["cancel", "abort"])("releases stream capacity after direct %s", async (mode) => {
  expect(await directlyCancelledEvents(mode)).toEqual({ initial: 200, status: 200 });
});
