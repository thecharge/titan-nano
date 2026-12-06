module TitanCoordination {
  function OwnershipFence(
    tokenMatches: bool,
    sessionMatches: bool,
    revisionMatches: bool,
    cancelled: bool,
    revoked: bool
  ): bool
    ensures OwnershipFence(tokenMatches, sessionMatches, revisionMatches, cancelled, revoked) ==> tokenMatches && sessionMatches && revisionMatches
    ensures OwnershipFence(tokenMatches, sessionMatches, revisionMatches, cancelled, revoked) ==> !cancelled && !revoked
  {
    tokenMatches && sessionMatches && revisionMatches && !cancelled && !revoked
  }

  function BudgetConservation(
    spent: nat,
    reserved: nat,
    requested: nat,
    budgetLimit: nat
  ): bool
    ensures BudgetConservation(spent, reserved, requested, budgetLimit) ==> spent + reserved + requested <= budgetLimit
  {
    spent + reserved + requested <= budgetLimit
  }

  function RevisionGuard(
    currentRevision: nat,
    expectedRevision: nat
  ): bool
    ensures RevisionGuard(currentRevision, expectedRevision) ==> currentRevision == expectedRevision
  {
    currentRevision == expectedRevision
  }

  function UpgradeBackupBeforeMigrate(
    backupVerified: bool,
    requestsHostSocket: bool,
    hasArbitraryCommand: bool
  ): bool
    ensures UpgradeBackupBeforeMigrate(backupVerified, requestsHostSocket, hasArbitraryCommand) ==> backupVerified
    ensures UpgradeBackupBeforeMigrate(backupVerified, requestsHostSocket, hasArbitraryCommand) ==> !requestsHostSocket && !hasArbitraryCommand
  {
    backupVerified && !requestsHostSocket && !hasArbitraryCommand
  }

  function JoinReadiness(
    requiredCount: nat,
    completedCount: nat,
    anyDependencyFailed: bool
  ): bool
    ensures JoinReadiness(requiredCount, completedCount, anyDependencyFailed) ==> completedCount >= requiredCount
    ensures JoinReadiness(requiredCount, completedCount, anyDependencyFailed) ==> !anyDependencyFailed
  {
    completedCount >= requiredCount && !anyDependencyFailed
  }

  function FormalProofReleaseGate(
    digestMatches: bool,
    proofPassed: bool,
    staleReport: bool
  ): bool
    ensures FormalProofReleaseGate(digestMatches, proofPassed, staleReport) ==> digestMatches && proofPassed && !staleReport
  {
    digestMatches && proofPassed && !staleReport
  }
}
