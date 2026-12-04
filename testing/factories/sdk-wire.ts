import type { CatalogEvent } from "@titan/types";

export const wireEvent: CatalogEvent = {
  sequence: "1",
  workspaceId: "00000000-0000-4000-8000-000000000001",
  authorId: "00000000-0000-4000-8000-000000000002",
  entryId: "00000000-0000-4000-8000-000000000003",
  action: "catalog.create",
  revision: 1,
};

export const wireCases = [
  { ending: "\n", chunkBytes: 0 },
  { ending: "\r\n", chunkBytes: 0 },
  { ending: "\r", chunkBytes: 0 },
  { ending: "\r\n", chunkBytes: 1 },
  { ending: "\r\n", chunkBytes: 7 },
  { ending: "\r", chunkBytes: 1 },
];

export function wireFrame(ending: string, prefix = "") {
  return `${prefix}id: 1\ndata: ${JSON.stringify(wireEvent)}\n\n`.replaceAll("\n", ending);
}

export const invalidWireFrames = [
  "id: 1\r\ndata: {}\r\n\r\n",
  "id: 1\rdata: {}\r\r",
  "event: error\r\ndata: {}\r\n\r\n",
  "event: error\rdata: {}\r\r",
];
