import { expect, test } from "bun:test";
import { queryBeforeDeadline } from "@titan/catalog";
import { cancellationFailure } from "../../factories/deadline.ts";

test("returns a cancellation error when a stalled query cannot be cancelled", async () => {
  const query = cancellationFailure();
  await expect(queryBeforeDeadline(query)).rejects.toThrow("Synthetic cancellation failure");
}, 8000);
