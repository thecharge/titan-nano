import { SdkProcessFixture, TestSchedule } from "@titan/constants";
import { unit } from "@titan/test-factories";
import {
  candidateCommitmentProcessCases,
  candidateDispatchCases,
  candidateLiveScriptCases,
} from "../cases/candidate-commitment.ts";
import {
  candidateCommitmentProcess,
  candidateDispatchProcess,
  candidateLiveScriptProcess,
} from "../factories/candidate-commitment-process.ts";

unit(
  candidateCommitmentProcess,
  candidateCommitmentProcessCases,
  SdkProcessFixture.CaseTimeout,
  TestSchedule.Concurrent,
);

unit(candidateDispatchProcess, candidateDispatchCases, SdkProcessFixture.CaseTimeout);

unit(candidateLiveScriptProcess, candidateLiveScriptCases, SdkProcessFixture.CaseTimeout);
