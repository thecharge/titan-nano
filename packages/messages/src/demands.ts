export const DemandMessages = {
  create: "Create an agreed demand turn graph with persona duties, evidence gates, and budget.",
  dispatch: "Dispatch or complete a turn strictly within the agreed demand plan and budget.",
  packet: "Assemble and accept a complete delivery packet with independent falsification proof.",
  release:
    "Advance an accepted delivery packet through separately authorized publication and verification.",
  read: "Read one permitted demand plan and its delivery packet state.",
  list: "List demand plans in the active workspace.",
  unplannedTurn: "This turn is not part of the agreed demand plan or has unfinished dependencies.",
  incompletePacket:
    "The delivery packet is missing required checks, independent challenge, or evidence links.",
  releaseDenied: "Publication or deployment verification requires explicit release authority.",
  missing: "This demand is not available.",
} as const;
