import { unit } from "@titan/test-factories";
import { testCleanupOwnerCases, testCleanupTargetCases } from "../cases/test-cleanup.ts";
import { checkedTestCleanupTarget, testCleanupOwner } from "../factories/test-cleanup.ts";

unit(testCleanupOwner, testCleanupOwnerCases);
unit(checkedTestCleanupTarget, testCleanupTargetCases);
