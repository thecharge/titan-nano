import { Support } from "@titan/constants";
import { z } from "zod";
export const SupportInputSchema = z.strictObject({
  kind: z.enum(Support.kinds),
  title: z.string().trim().min(1).max(Support.titleLimit),
  details: z.string().trim().min(1).max(Support.detailLimit),
  platform: z.enum(Support.platforms),
  harness: z.string().trim().min(1).max(Support.harnessLimit),
});
export const SupportDraftSchema = z.strictObject({
  kind: z.enum(Support.kinds),
  title: z.string(),
  body: z.string(),
  url: z.url(),
  redactions: z.int().nonnegative(),
  published: z.literal(false),
  warning: z.string(),
});
export const SupportResultSchema = z.strictObject({ result: SupportDraftSchema });
export type SupportDraft = z.infer<typeof SupportDraftSchema>;
