module TitanComponents {
  function CircuitIsolation(
    targetCircuitOpen: bool,
    otherCircuitOpen: bool,
    grantActive: bool
  ): bool
    ensures CircuitIsolation(targetCircuitOpen, otherCircuitOpen, grantActive) ==> !targetCircuitOpen && grantActive
    ensures !targetCircuitOpen && grantActive ==> CircuitIsolation(targetCircuitOpen, otherCircuitOpen, grantActive)
  {
    !targetCircuitOpen && grantActive
  }

  function RetryBackoffBounded(
    attemptsUsed: nat,
    maxAttempts: nat,
    delayMs: nat,
    minBackoffMs: nat
  ): bool
    ensures RetryBackoffBounded(attemptsUsed, maxAttempts, delayMs, minBackoffMs) ==> attemptsUsed < maxAttempts && delayMs >= minBackoffMs
  {
    attemptsUsed < maxAttempts && delayMs >= minBackoffMs
  }

  function UncertainOutcomeGuard(
    outcomeUncertain: bool,
    explicitlyReconciled: bool,
    grantActive: bool
  ): bool
    ensures UncertainOutcomeGuard(outcomeUncertain, explicitlyReconciled, grantActive) ==> grantActive
    ensures UncertainOutcomeGuard(outcomeUncertain, explicitlyReconciled, grantActive) && outcomeUncertain ==> explicitlyReconciled
  {
    grantActive && (!outcomeUncertain || explicitlyReconciled)
  }

  function RevokedAccessBlocksRecovery(
    grantActive: bool,
    tokenMatches: bool,
    revisionMatches: bool
  ): bool
    ensures RevokedAccessBlocksRecovery(grantActive, tokenMatches, revisionMatches) ==> grantActive && tokenMatches && revisionMatches
  {
    grantActive && tokenMatches && revisionMatches
  }
}
