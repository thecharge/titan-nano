import {
  MutationGroup,
  type MutationTargets,
  type RequestAccessMutationTargets,
} from "@titan/constants";
import { z } from "zod";
export type MutationTarget = (typeof MutationTargets | typeof RequestAccessMutationTargets)[number];
export const MutationSelectionSchema = z.array(z.enum(MutationGroup)).max(1);
