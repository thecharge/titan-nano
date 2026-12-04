module TitanLease {
  function Accept(
    running: bool,
    actor: string,
    caller: string,
    session: string,
    expectedSession: string,
    token: string,
    expectedToken: string,
    expiresAt: int,
    now: int,
    startedAt: int,
    maximumRuntime: int
  ): bool
    ensures Accept(running, actor, caller, session, expectedSession, token, expectedToken, expiresAt, now, startedAt, maximumRuntime) ==> running
    ensures Accept(running, actor, caller, session, expectedSession, token, expectedToken, expiresAt, now, startedAt, maximumRuntime) ==> actor == caller
    ensures Accept(running, actor, caller, session, expectedSession, token, expectedToken, expiresAt, now, startedAt, maximumRuntime) ==> session == expectedSession
    ensures Accept(running, actor, caller, session, expectedSession, token, expectedToken, expiresAt, now, startedAt, maximumRuntime) ==> token == expectedToken
    ensures Accept(running, actor, caller, session, expectedSession, token, expectedToken, expiresAt, now, startedAt, maximumRuntime) ==> now >= 0 && startedAt >= 0 && startedAt <= now
    ensures Accept(running, actor, caller, session, expectedSession, token, expectedToken, expiresAt, now, startedAt, maximumRuntime) ==> maximumRuntime > 0 && expiresAt > now && now - startedAt < maximumRuntime
    ensures running && actor == caller && session == expectedSession && token == expectedToken && now >= 0 && startedAt >= 0 && startedAt <= now && maximumRuntime > 0 && expiresAt > now && now - startedAt < maximumRuntime ==> Accept(running, actor, caller, session, expectedSession, token, expectedToken, expiresAt, now, startedAt, maximumRuntime)
  {
    TITAN_LEASE_BODY
  }
}
