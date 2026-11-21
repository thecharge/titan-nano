import { unit } from "@titan/test-factories";
import {
  candidateCommitmentPhaseCases,
  candidateCommitmentPublicationCases,
  candidateCommitmentRecoveryCases,
  candidateEngineSelectionCases,
  candidateScriptEngineCases,
} from "../cases/candidate-commitment.ts";
import {
  candidateCommitmentPhase,
  candidateCommitmentPublication,
  candidateCommitmentRecovery,
  candidateEngineSelection,
  candidateScriptEngine,
} from "../factories/candidate-commitment.ts";

unit(candidateCommitmentRecovery, candidateCommitmentRecoveryCases);

unit(candidateCommitmentPhase, candidateCommitmentPhaseCases);

unit(candidateCommitmentPublication, candidateCommitmentPublicationCases);

unit(candidateEngineSelection, candidateEngineSelectionCases);

unit(candidateScriptEngine, candidateScriptEngineCases);
