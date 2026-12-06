# Run a workflow with connected harnesses

Open **Workflow runs** in the dashboard. Select a saved workflow and write its work brief. Titan saves the workflow version, skills, personas, and their linked inputs. Starting a run does not launch a model or execute a script on the host.

A run is private to its owner and listed participants. Each participant also needs current access to every pinned input. A participant list cannot grant access to private knowledge or skills. Removing input access blocks later reads, claims, results, and stream delivery.

Removing a workflow, skill, or persona blocks new runs that use it, including earlier saved versions. Existing run history stays readable under current access. Retrying an already saved start request returns that same run; it does not create another run.

## Claim and report work

Choose **Claim task** for a ready task. Give the harness a name and a session ID. A session ID separates two harness sessions for the same person. The claim has a time limit and a new token. The token identifies this claim. Titan checks the person, session, token, deadline, and run version before saving a result.

Use **Save result** to report work or a failed attempt. A later task becomes ready after its required earlier tasks report success. Independent tasks can be claimed together. The run version prevents competing changes from overwriting one another. Read the run again after a conflict.

Choose **Extend claim** before the deadline when work needs more time. MCP provides `runs_renew`; the API and SDK use `runs.renew`. Send the current run version, task, session ID, token, and requested time in seconds. Renewal keeps the token and attempt count. It cannot revive an expired claim or exceed the one-hour run limit. Read the run again before each renewal or result. Reuse the same request key only to retry the same request.

New claims also stop at the run deadline. Titan refuses results after that deadline even if a saved claim shows more time.

```mermaid
flowchart TD
  Start[Start pinned workflow] --> Queue[Wait for a connected harness]
  Queue --> Claim[Claim a ready task]
  Claim --> Work[Harness performs work]
  Work --> Check{Current claim and access?}
  Check -->|No| Refuse[Refuse result]
  Check -->|Yes| Report[Save report]
  Report --> Result{Work reported successful?}
  Result -->|Yes| Next[Make dependent tasks ready]
  Result -->|No| Budget{Attempts remain?}
  Budget -->|Yes| Queue
  Budget -->|No| Failed[Keep failed task for inspection]
  Next --> Review[Wait for independent review]
```

The TypeScript SDK uses the same operations as MCP and the dashboard. Use the ID returned when you save the workflow.

```typescript
const started = await titan.call("runs.start", {
  requestKey: crypto.randomUUID(),
  workflow: { id: workflowId, revision: 1 },
  brief: "Build the change and retain the test results.",
});
const sessionId = crypto.randomUUID();
const claimed = await titan.call("runs.claim", {
  id: started.result.id,
  expectedRevision: started.result.revision,
  requestKey: crypto.randomUUID(),
  step: "build",
  sessionId,
  harness: "My coding harness",
});
```

Read `claimed.result.steps` for the pinned skill, persona, instructions, and token. Perform the work through the harness. Call `runs.finish` with that token, session ID, observed revision, result, and a new request key. Reuse a request key only when retrying the same request. Titan returns the saved result without another state change.

## Inspect progress and failures

Use `runs.read` for a run or `runs.list` for a bounded page. Filter the list with `state: "failed"` to inspect tasks that exhausted their attempts. Each task allows three attempts. Expired claims can be replaced. A replaced claim cannot submit a result. Only the owner can cancel a run. Cancellation stops new claims and reports; it does not undo external work.

Each run keeps at most 128 work changes and one final change. The final slot is reserved for cancellation or a result that closes the run. At the limit, Titan refuses further renewals and unfinished work. It keeps earlier history. This also lets an existing full run close after an update.

Active records have a 524,288-byte limit. A closing change has a separate allowance of 193,024 bytes. This covers two saved copies of the final result, JSON escaping, and final event fields. Further active work cannot use that allowance. Closed records still have a fixed size limit. Earlier records near the active limit can close without deleting their history.

Use `runs.events` with a run ID and cursor for saved changes. The HTTP operation accepts `text/event-stream` for live updates. The SDK exposes the same stream through `titan.events({ id, after })`. The dashboard uses it to announce later changes. Reload when ready; it preserves the page while you edit.

![Workflow tasks and claim controls](./images/workflow-runs.png)

## Current limits

Runs allow at most sixteen steps, thirty-two participants, and 128 linked inputs. Claim times are between one and 300 seconds. New claims stop after one hour. An active run has a 512 KiB size limit. These are current product limits, not measured capacity claims.

Harness reports await independent review. This path does not implement script execution, automatic scheduling, effect recovery, project membership, federation, or release approval. It does not provide complete retry replay or runtime recursion checks. Those v2 requirements remain open.

## Test results

Producer: `workflow-runs`.

The tests created pinned workflow runs through MCP and reported work through the SDK. Real PostgreSQL retained results after server replacement. Competing claims had exactly one winner. Stale tokens, wrong sessions, stale revisions, and revoked inputs were refused. Three failed attempts stopped further claims and remained visible in the dashboard. Desktop and 320-pixel browser journeys saved results with no measured overflow or accessibility findings. SDK event streams replayed saved run changes. Harness reports did not grant review or release approval. HTTP and MCP extended live claims. SDK retries kept the same saved result and one attempt. Expired claims, wrong tokens, foreign sessions, stale versions, and excessive durations were refused.

Runtime: Bun 1.4.5.

Input SHA-256: `c66aeb36583f0a27c4a39f9a044f9043463f31d639110360aa66d1aaf4537a65`.

This output remains staged. The complete documentation gate has not passed.
