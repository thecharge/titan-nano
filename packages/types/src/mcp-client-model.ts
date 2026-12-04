import { z } from "zod";

export const ClientModelRequestSchema = z.object({
  model: z.string().max(256).optional(),
  stream: z.boolean().optional(),
  tools: z
    .array(
      z.object({
        name: z.string().max(256).optional(),
        tools: z
          .array(z.object({ name: z.string().max(256) }))
          .max(256)
          .optional(),
        function: z.object({ name: z.string().max(256) }).optional(),
        functionDeclarations: z
          .array(z.object({ name: z.string().max(256) }))
          .max(256)
          .optional(),
      }),
    )
    .max(256)
    .optional(),
});

export const ClientMcpRequestSchema = z.object({
  method: z.string().max(256),
  params: z.object({ name: z.string().max(256).optional() }).optional(),
});
