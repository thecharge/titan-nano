export const FormalVerdict = {
  verified: "verified",
  contradictoryBase: "contradictory_base",
  contradictoryCandidate: "contradictory_candidate",
  unsupportedQuantifier: "unsupported_quantifier",
  timedOut: "timed_out",
  resourceLimited: "resource_limited",
} as const;
export const FormalVerdicts = [
  FormalVerdict.verified,
  FormalVerdict.contradictoryBase,
  FormalVerdict.contradictoryCandidate,
  FormalVerdict.unsupportedQuantifier,
  FormalVerdict.timedOut,
  FormalVerdict.resourceLimited,
] as const;

export const MergePlanStatus = {
  planned: "planned",
  applied: "applied",
  undone: "undone",
} as const;
export const MergePlanStatuses = [
  MergePlanStatus.planned,
  MergePlanStatus.applied,
  MergePlanStatus.undone,
] as const;

export const DeadLetterState = {
  retrying: "retrying",
  deadLetter: "dead_letter",
  replayed: "replayed",
  succeeded: "succeeded",
} as const;
export const DeadLetterStates = [
  DeadLetterState.retrying,
  DeadLetterState.deadLetter,
  DeadLetterState.replayed,
  DeadLetterState.succeeded,
] as const;

export const CauseDomain = {
  workflow: "workflow",
  automation: "automation",
  knowledge: "knowledge",
  ingestion: "ingestion",
  federation: "federation",
} as const;
export const CauseDomains = [
  CauseDomain.workflow,
  CauseDomain.automation,
  CauseDomain.knowledge,
  CauseDomain.ingestion,
  CauseDomain.federation,
] as const;

export const CauseStopReason = {
  admitted: "admitted",
  loopDetected: "loop_detected",
  depthExceeded: "depth_exceeded",
  stepsExceeded: "steps_exceeded",
  repeatExceeded: "repeat_exceeded",
  timeExceeded: "time_exceeded",
} as const;
export const CauseStopReasons = [
  CauseStopReason.admitted,
  CauseStopReason.loopDetected,
  CauseStopReason.depthExceeded,
  CauseStopReason.stepsExceeded,
  CauseStopReason.repeatExceeded,
  CauseStopReason.timeExceeded,
] as const;

export const ReliabilityOperations = {
  solveFormal: "reliability.solve_formal",
  registerContent: "reliability.register_content",
  mergePlan: "reliability.merge_plan",
  mergeApply: "reliability.merge_apply",
  mergeUndo: "reliability.merge_undo",
  jobRecord: "reliability.job_record",
  jobReplay: "reliability.job_replay",
  jobsList: "reliability.jobs_list",
  causeCheck: "reliability.cause_check",
} as const;

export const ReliabilityTools = {
  [ReliabilityOperations.solveFormal]: "reliability_solve_formal",
  [ReliabilityOperations.registerContent]: "reliability_register_content",
  [ReliabilityOperations.mergePlan]: "reliability_merge_plan",
  [ReliabilityOperations.mergeApply]: "reliability_merge_apply",
  [ReliabilityOperations.mergeUndo]: "reliability_merge_undo",
  [ReliabilityOperations.jobRecord]: "reliability_job_record",
  [ReliabilityOperations.jobReplay]: "reliability_job_replay",
  [ReliabilityOperations.jobsList]: "reliability_jobs_list",
  [ReliabilityOperations.causeCheck]: "reliability_cause_check",
} as const;

export const ReliabilityLimits = {
  view: "reliability",
  href: "/dashboard?view=reliability",
  maxClauses: 32,
  maxVariables: 8,
  defaultTimeoutMs: 1500,
  maxTimeoutMs: 5000,
  maxOutputBytes: 16384,
  maxAttempts: 20,
  maxGrants: 16,
  maxChainSteps: 64,
  defaultMaxDepth: 8,
  defaultMaxSteps: 32,
  defaultMaxRepeats: 3,
  defaultMaxElapsedMs: 30000,
  solverFlags: ["-e"] as readonly string[],
  quantifierPattern: /\b(for\s*all|exists)\b|[∀∃]/i,
  negationPattern: /^!/,
  solverScript: [
    "const payload = JSON.parse(await new Response(Bun.stdin.stream()).text());",
    "const spin = Number(payload.simulateSpinMs || 0);",
    "if (spin > 0) await Bun.sleep(spin);",
    "const evalClause = (clause, env) => clause.some((lit) => {",
    "  const neg = lit.startsWith('!');",
    "  const val = Boolean(env.get(neg ? lit.slice(1) : lit));",
    "  return neg ? !val : val;",
    "});",
    "const isSat = (clauses, vars) => {",
    "  const total = 1 << vars.length;",
    "  for (let mask = 0; mask < total; mask++) {",
    "    const env = new Map();",
    "    for (let i = 0; i < vars.length; i++) env.set(vars[i], Boolean((mask >> i) & 1));",
    "    if (clauses.every((c) => evalClause(c, env))) return true;",
    "  }",
    "  return false;",
    "};",
    "const base = payload.baseClauses;",
    "const candidate = payload.candidateClauses;",
    "const vars = [...new Set([...base, ...candidate].flat().map((l) => l.startsWith('!') ? l.slice(1) : l))].sort();",
    "const verdict = !isSat(base, vars) ? 'contradictory_base' : !isSat([...base, ...candidate], vars) ? 'contradictory_candidate' : 'verified';",
    "console.log(JSON.stringify({ verdict, variables: vars.length }));",
  ].join("\n"),
  safePath: "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin",
  pathKey: "PATH",
  pipe: "pipe",
  kill: "SIGKILL",
} as const;

export const ReliabilitySql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_scoped_content (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
    scope_key text NOT NULL,
    content_digest text NOT NULL,
    item_id uuid NOT NULL,
    record jsonb NOT NULL,
    PRIMARY KEY(workspace_id, scope_key, content_digest));
    CREATE TABLE IF NOT EXISTS titan_merge_plan (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      id uuid NOT NULL,
      revision integer NOT NULL CHECK(revision>0),
      status text NOT NULL,
      record jsonb NOT NULL,
      PRIMARY KEY(workspace_id, id));
    CREATE TABLE IF NOT EXISTS titan_dead_letter_job (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      id uuid NOT NULL,
      revision integer NOT NULL CHECK(revision>0),
      state text NOT NULL,
      record jsonb NOT NULL,
      PRIMARY KEY(workspace_id, id));
    CREATE TABLE IF NOT EXISTS titan_cause_chain (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      chain_id uuid NOT NULL,
      record jsonb NOT NULL,
      PRIMARY KEY(workspace_id, chain_id));
    CREATE TABLE IF NOT EXISTS titan_reliability_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      identity_id uuid NOT NULL,
      operation text NOT NULL,
      request_key text NOT NULL,
      digest text NOT NULL,
      response jsonb NOT NULL,
      PRIMARY KEY(workspace_id, identity_id, operation, request_key));`,
  scopedRead: `SELECT record FROM titan_scoped_content WHERE workspace_id=$1 AND scope_key=$2 AND content_digest=$3 FOR UPDATE`,
  scopedInsert: `INSERT INTO titan_scoped_content(workspace_id,scope_key,content_digest,item_id,record)
    VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT (workspace_id,scope_key,content_digest) DO NOTHING`,
  mergeCreate: `INSERT INTO titan_merge_plan(workspace_id,id,revision,status,record) VALUES ($1,$2,1,$3,$4::jsonb)`,
  mergeRead: `SELECT record FROM titan_merge_plan WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  mergeUpdate: `UPDATE titan_merge_plan SET revision=$3,status=$4,record=$5::jsonb WHERE workspace_id=$1 AND id=$2`,
  jobRead: `SELECT record FROM titan_dead_letter_job WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  jobUpsert: `INSERT INTO titan_dead_letter_job(workspace_id,id,revision,state,record)
    VALUES ($1,$2,$3,$4,$5::jsonb)
    ON CONFLICT (workspace_id,id) DO UPDATE SET revision=EXCLUDED.revision,state=EXCLUDED.state,record=EXCLUDED.record`,
  jobList: `SELECT record FROM titan_dead_letter_job WHERE workspace_id=$1 ORDER BY id LIMIT $2`,
  chainRead: `SELECT record FROM titan_cause_chain WHERE workspace_id=$1 AND chain_id=$2 FOR UPDATE`,
  chainUpsert: `INSERT INTO titan_cause_chain(workspace_id,chain_id,record)
    VALUES ($1,$2,$3::jsonb) ON CONFLICT (workspace_id,chain_id) DO UPDATE SET record=EXCLUDED.record`,
  replay: `SELECT digest,response FROM titan_reliability_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_reliability_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
