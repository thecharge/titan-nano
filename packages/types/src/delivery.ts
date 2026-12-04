import { DeliveryChecks } from "@titan/constants";
import { z } from "zod";

export const DeliveryCheckSchema = z.enum(DeliveryChecks);
export type DeliveryCheckName = z.infer<typeof DeliveryCheckSchema>;
