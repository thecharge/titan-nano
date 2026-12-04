import { expect, test } from "bun:test";
import { directlyCancelledEvents } from "../../factories/direct-events.ts";

test.each(["cancel", "abort"])("releases stream capacity after direct %s", async (mode) => {
  expect(await directlyCancelledEvents(mode)).toEqual({ initial: 200, status: 200 });
});
