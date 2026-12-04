export const EventMessages = {
  read: "Read later committed catalog events under current permissions.",
  capacity: "The server has reached its limit for active event streams.",
} as const;

export const eventFrame = (sequence: string, payload: string) =>
  `id: ${sequence}\nevent: catalog\ndata: ${payload}\n\n`;
