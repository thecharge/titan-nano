import { SdkDelivery } from "@titan/constants";
import { unit } from "@titan/test-factories";
import {
  requestTurnCrossRunCases,
  requestTurnParallelCases,
} from "../cases/request-turn-parallel.ts";
import { requestTurnCrossRun, requestTurnParallel } from "../factories/request-turn-parallel.ts";

unit(requestTurnParallel, requestTurnParallelCases, SdkDelivery.DaemonTimeout);
unit(requestTurnCrossRun, requestTurnCrossRunCases, SdkDelivery.DaemonTimeout);
