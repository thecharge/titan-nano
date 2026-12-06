module TitanAutomations {
  function AdmitOccurrence(
    automationEnabled: bool,
    scheduleEnabled: bool,
    ownerGenerationMatches: bool,
    occurrenceAlreadyRecorded: bool
  ): bool
    ensures AdmitOccurrence(automationEnabled, scheduleEnabled, ownerGenerationMatches, occurrenceAlreadyRecorded) ==> automationEnabled && scheduleEnabled
    ensures AdmitOccurrence(automationEnabled, scheduleEnabled, ownerGenerationMatches, occurrenceAlreadyRecorded) ==> ownerGenerationMatches && !occurrenceAlreadyRecorded
  {
    automationEnabled && scheduleEnabled && ownerGenerationMatches && !occurrenceAlreadyRecorded
  }

  function AllowRetry(
    attemptsUsed: nat,
    maxAttempts: nat,
    uncertainEffect: bool,
    reconciled: bool
  ): bool
    ensures AllowRetry(attemptsUsed, maxAttempts, uncertainEffect, reconciled) ==> attemptsUsed < maxAttempts
    ensures AllowRetry(attemptsUsed, maxAttempts, uncertainEffect, reconciled) && uncertainEffect ==> reconciled
  {
    attemptsUsed < maxAttempts && (!uncertainEffect || reconciled)
  }

  function AllowSignalDispatch(
    automationEnabled: bool,
    signatureValid: bool,
    grantPresent: bool,
    causeDepth: nat,
    maxCauseDepth: nat
  ): bool
    ensures AllowSignalDispatch(automationEnabled, signatureValid, grantPresent, causeDepth, maxCauseDepth) ==> automationEnabled && signatureValid && grantPresent
    ensures AllowSignalDispatch(automationEnabled, signatureValid, grantPresent, causeDepth, maxCauseDepth) ==> causeDepth <= maxCauseDepth
  {
    automationEnabled && signatureValid && grantPresent && causeDepth <= maxCauseDepth
  }

  function RestoreDefaultsDisabled(
    restoredEnabled: bool,
    checksumValid: bool
  ): bool
    ensures RestoreDefaultsDisabled(restoredEnabled, checksumValid) ==> !restoredEnabled && checksumValid
  {
    !restoredEnabled && checksumValid
  }
}
