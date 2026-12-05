import { expect, test } from "bun:test";
import { revokedWaitingWriter } from "../../factories/item-writer-races.ts";
import {
  itemWriterJourney,
  refusedWriterEdit,
  writableContents,
} from "../../factories/item-writers.ts";

test.each(
  writableContents.filter((content) => content.kind === "skill" || content.kind === "knowledge"),
)("keeps writer edits and revoked replies scoped for $kind", async (content) => {
  expect(await itemWriterJourney(content, "api")).toEqual({
    old: 404,
    visible: true,
    revision: 3,
    author: true,
    ownerRead: true,
    replay: true,
    retainedKnowledgeOwner: true,
    deniedReplay: 404,
    deniedRead: 404,
    hiddenEvents: [],
    readerRead: 200,
    readerReplay: 404,
  });
});
test.each(["reader-role", "sharing", "project", "knowledge-owner"])(
  "refuses writer changes without permission: %s",
  async (mode) => {
    expect(await refusedWriterEdit(mode)).toEqual({ status: 403, unchanged: true });
  },
);
test.each([
  { label: "Remove all access", retainReader: false, replay: false },
  { label: "Keep reading access", retainReader: true, replay: false },
  { label: "Replay after all access ends", retainReader: false, replay: true },
  { label: "Replay with reading access", retainReader: true, replay: true },
])(
  "checks current grants after waiting for revocation: $label",
  async ({ label, retainReader, replay }) => {
    expect(await revokedWaitingWriter(label, retainReader, replay)).toEqual({
      revokePaused: true,
      writerWaited: true,
      result: "NOT_FOUND",
      revision: replay ? 3 : 2,
    });
  },
);
