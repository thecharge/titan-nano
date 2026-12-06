module TitanArbitration {
  function AdmitChallenger(
    actorId: string,
    builderId: string,
    builderPersonaId: string,
    challengerPersonaId: string,
    hasBuilderPersona: bool,
    hasChallengerPersona: bool,
    actorPreviouslyBuilt: bool
  ): bool
    ensures AdmitChallenger(actorId, builderId, builderPersonaId, challengerPersonaId, hasBuilderPersona, hasChallengerPersona, actorPreviouslyBuilt) ==> actorId != builderId
    ensures AdmitChallenger(actorId, builderId, builderPersonaId, challengerPersonaId, hasBuilderPersona, hasChallengerPersona, actorPreviouslyBuilt) ==> !actorPreviouslyBuilt
    ensures AdmitChallenger(actorId, builderId, builderPersonaId, challengerPersonaId, hasBuilderPersona, hasChallengerPersona, actorPreviouslyBuilt) ==> !(hasBuilderPersona && hasChallengerPersona && builderPersonaId == challengerPersonaId)
  {
    actorId != builderId &&
    !actorPreviouslyBuilt &&
    !(hasBuilderPersona && hasChallengerPersona && builderPersonaId == challengerPersonaId)
  }

  function AdmitStepAcceptance(
    requireChallenge: bool,
    hasActiveRefutation: bool,
    independentPassBoundToDigest: bool,
    allRequiredChallengersPassed: bool
  ): bool
    ensures AdmitStepAcceptance(requireChallenge, hasActiveRefutation, independentPassBoundToDigest, allRequiredChallengersPassed) ==> !hasActiveRefutation
    ensures AdmitStepAcceptance(requireChallenge, hasActiveRefutation, independentPassBoundToDigest, allRequiredChallengersPassed) && requireChallenge ==> independentPassBoundToDigest && allRequiredChallengersPassed
  {
    !hasActiveRefutation &&
    (!requireChallenge || (independentPassBoundToDigest && allRequiredChallengersPassed))
  }
}
