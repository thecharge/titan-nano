module TitanFederation {
  function TermFencing(
    requestTerm: nat,
    currentTerm: nat,
    linkActive: bool
  ): bool
    ensures TermFencing(requestTerm, currentTerm, linkActive) ==> requestTerm >= currentTerm && linkActive
  {
    requestTerm >= currentTerm && linkActive
  }

  function HierarchyAuthority(
    orgMatches: bool,
    parentGranted: bool,
    requestedScopeWithinParent: bool,
    revoked: bool
  ): bool
    ensures HierarchyAuthority(orgMatches, parentGranted, requestedScopeWithinParent, revoked) ==> orgMatches && parentGranted && requestedScopeWithinParent && !revoked
  {
    orgMatches && parentGranted && requestedScopeWithinParent && !revoked
  }

  function PartitionQuorum(
    acknowledgements: nat,
    totalNodes: nat,
    linkActive: bool
  ): bool
    ensures PartitionQuorum(acknowledgements, totalNodes, linkActive) ==> totalNodes > 0 && acknowledgements * 2 > totalNodes && linkActive
  {
    totalNodes > 0 && acknowledgements * 2 > totalNodes && linkActive
  }

  function RetractionPropagation(
    retracted: bool,
    incomingRevision: nat,
    retractionRevision: nat
  ): bool
    ensures RetractionPropagation(retracted, incomingRevision, retractionRevision) ==> !retracted || incomingRevision > retractionRevision
  {
    !retracted || incomingRevision > retractionRevision
  }
}
