import { unit } from "@titan/test-factories";
import { liveScriptGuardCases, liveScriptGuardResourceCases } from "../cases/live-script-guard.ts";
import { liveScriptGuard, liveScriptGuardResources } from "../factories/live-script-guard.ts";

unit(liveScriptGuard, liveScriptGuardCases);
unit(liveScriptGuardResources, liveScriptGuardResourceCases);
