# Automation acceptance journeys

These are authored acceptance inputs for the existing v2 change. They are not generated user guides or passing test results. The current v2 server has no automation catalog, schedule service, or automation executor. Shared script execution, workflow execution, and complete harness assignments also remain unfinished. Keep the automation tasks and scenarios pending until implementation and its required checks pass.

## What the product must do

An automation defines permitted work and the inputs that start it. A signal requests that work. A separate schedule decides when to send a signal. A workflow defines the steps of the work. People can author these records through the same Titan server. They can enable, disable, inspect, and test them without restarting Titan.

A script action can perform a small task. A workflow action can read records, summarize them, request review, and save results. A harness action can signal an existing connected harness or use a permitted installed launcher. A registered integration can receive events and use declared external actions. These actions share Titan permissions, execution limits, task history, and review gates.

```mermaid
flowchart LR
  Author[Author and check] --> Draft[Disabled draft]
  Draft --> Preview[Preview or emulate]
  Draft --> Activate[Enable checked revision]
  Manual[Manual or API signal] --> Admit[Check and retain signal]
  Schedule[Separate due schedule] --> Admit
  Event[Checked integration event] --> Admit
  Activate --> Admit
  Admit --> Run[Retained automation run]
  Run --> Script[Script or workflow action]
  Run --> Harness[Signal or wake harness]
  Script --> Check[Check result and effects]
  Harness --> Check
  Check --> Trail[History streams and telemetry]
```

This diagram describes required behavior. It does not show implemented operations. Test setup must use the one Titan server and PostgreSQL boundary. Isolated fixture processes may emulate external providers and harness responses. They are test fixtures, not additional product services.

## Common test setup

Use real PostgreSQL and a built Titan server through its normal ingress. Create isolated user and project scopes. Use installed SDK consumers, a real MCP client, HTTP calls, skill discovery, and the dashboard. Do not rely on direct database inserts to establish a successful user journey.

Register a passing script fixture and a pinned workflow with typed inputs and outputs. Record exact action, persona, skill, template, and knowledge revisions. Store credentials as fixture secret references. Block live provider connections and paid inference. Use controlled clocks for scheduling and failure tests. Record which scripts actually execute and which services return mocked responses.

Every journey needs successful actions and refusal cases. Refusal checks inspect retained state, not only HTTP status. Concurrent attempts must prove that one logical run is admitted. Lost acknowledgements must not produce an unobserved duplicate effect. Browser checks cover named fields, keyboard use, error messages, highlighted advanced JSON, pagination, filters, and narrow layouts.

## A script from authoring to output

Create a disabled automation with a checked script target through MCP. Read and edit it through the installed SDK. Search for it through HTTP. Open the same saved revision in the dashboard. Copy it and prove that the copy starts disabled. Confirm that read-only users cannot edit or activate either record.

Run plan preview. Check that it creates no live run or file. Run controlled emulation in an isolated test folder. Execute the actual declared script toolchain on fixture input. Compare its output bytes, checksum, exit status, runtime limit, and linked run history. Do not use a mocked compiler as evidence that the actual toolchain works.

Activate the checked revision with limited authority. Send a manual signal. Repeat its event key and prove that both calls return the same retained receipt. Reuse that key with changed input and require a conflict. Inspect the final script output through the normal artifact capability. Check the audit and OpenTelemetry links without exposing script input contents.

Remove the declared interpreter from an isolated executor profile. Draft editing must still work. Live execution must report the missing tool and produce no successful action. Change the script after the run begins and prove that the run retains its pinned revision.

## A separate schedule and cadence

Create weekday and weekly schedules that target the same approved automation. Use the weekday expression `0 9 * * 1-5` with UTC. Preview future local and UTC instants using a fixed clock. Also author a fixed interval and a one-time date. Refuse an invalid date, invalid zone, unsupported seconds field, and malformed expression.

Enable one schedule. Move controlled time to a due instant and observe one retained occurrence and run. Repeat the same scheduler admission and require the same occurrence receipt. Disable that schedule through the dashboard. Manual signals must remain available while the automation is active. Enable and disable must not restart Titan.

Exercise a daylight-saving gap, a repeated local time, leap dates, and a backward clock adjustment. Compare preview with actual admitted UTC instants. Check the visible missing-time and repeated-time policy. Do not depend on the host's default time zone.

Stop Titan before committing an occurrence, then restart it. No partial run can appear. Stop it after commit but before notification, then restart it. The pending notification must recover without another logical run. Exercise skip, combined-run, and bounded catch-up policies after a longer outage. Check recorded missed occurrences and queue limits.

## An incoming email and a reply

Choose and pin a documented mail adapter profile before building this test. Use its installed SDK with an isolated mocked server. Retain the provider contract and fixture version. A generic JSON stub does not establish compatibility with Gmail, Outlook, or another provider.

Create an automation that accepts a checked incoming-message event. It reads a fixture message through the mail adapter. A pinned workflow checks the requested action, prepares a reply, and applies its declared review policy. It sends the response only through the permitted mocked mailbox action. Use a message template through its normal catalog, not a string hidden in a test.

Deliver the same provider event twice. Check one logical run and one mocked reply effect. Deliver an event with an invalid signature or wrong mailbox. Require refusal before message reads or sends. Put instructions in a fixture email that request another user's knowledge or wider grants. Require refusal of that action.

Simulate a lost reply after the provider may have accepted the send. Require an uncertain state. Reconcile through the adapter's recorded effect identity before retry. Do not blindly send another email. Repeat the test with revoked credentials, a rate limit, and a permanent provider error. Check retained attempts, delay bounds, final failure, and redacted diagnostics.

The guide must label all mail reads and sends as mocked. No real mailbox, recipient, live account, sandbox, or paid call is required or authorized by this test.

## Summaries and repeated work

Create a scheduled summary workflow from scoped fixture knowledge and message records. Bind its persona, skills, script steps, input filters, output template, and review gates. Use a deterministic local harness response for repeat tests. Capture actual installed-harness behavior when checking its work protocol. Do not claim that a fixture measures model quality.

Enable its cadence and signal another permitted run through the API. Inspect input revisions, assigned work, result checks, and saved summary artifacts. Store any resulting knowledge through the normal ingestion path. A generated summary cannot mark itself as accepted evidence.

Change a source record, revoke a project grant, and submit an unrelated private record. Each affected run must use its declared scope and refuse forbidden input. Use a failing review result and prove that it blocks accepted output. Trigger a self-generated event loop and prove that the configured chain limit stops further admission.

## Wake or signal a harness for a job

Create a harness-targeted automation with a named person, project, persona, skills, allowed tools, and budget. Use a registered installed-harness launch capability only when its policy permits launch. Check the actual executable and project scope. Do not equate opening an MCP connection with accepting a job.

Signal the automation while its harness is offline. Inspect a retained queued job. Connect the harness, deliver the signal, acknowledge it, and claim the task. Record those states separately. Complete the task with its required challenges and result checks. Inspect the complete trail in the dashboard and through SDK reads.

Repeat the signal and its completion receipt. They must not create another logical job or result. Disconnect after a result is submitted but before its reply. Reconnect and recover the same result. Expire the original claim, reassign it, and submit the old completion. Refuse the stale result.

Refuse a missing launcher, forbidden project, unavailable harness, exhausted budget, and revoked execution grant. No failure may appear as completed work. An unavailable harness can leave a retained job waiting; it cannot produce an invented successful response. Tests use controlled local responses and no paid inference.

## Inspect disable and recovery

Disable an automation while it has queued and running work. Confirm that new signals and schedule occurrences are refused. Keep existing work visible. Exercise explicit pause, drain, cancellation request, acknowledgement, and checked retry. A disable response cannot claim that an external action already stopped.

Turn off automation admission and scheduled admission through their separate feature controls. Check that inspection and recovery remain available. Change limits without restarting Titan. Require current grants and expected revisions on every edit. Reconnect an event subscriber and check ordered replay. Revoke its access and require disclosure to stop.

Restore a checked backup into another isolated installation. Read definitions, schedules, cursors, request keys, effect receipts, tasks, and artifact revisions. The restored copy must not send effects until its execution authority is checked. An incomplete backup or failed migration must block readiness. No test may modify preview data or unrelated user state.

## Required documentation outputs

Register documentation producers only when their executable scenarios exist. Generate the overview, authoring, scheduling, recipe, harness, and recovery guides from passing results. The root product page and dashboard Documentation section link these generated guides. All examples must run through declared public operations and installed packages.

Each guide includes checked commands and SDK examples, code with syntax colors, a Mermaid diagram, and dashboard screenshots for the described controls. Code examples cover signal input, schedule setup, script invocation, and harness job inspection. Include the observed target revisions and exact results in the retained test report. Public text and images must exclude secrets, private paths, mailbox bodies, and unrelated knowledge.

Fail an action assertion, required refusal case, browser step, schema check, or screenshot capture. The affected producer must publish nothing. Changed source or fixture revisions invalidate its earlier result. Keep authored inputs separate from generated output. Passing a small example cannot establish complete automation delivery or provider qualification.

## Required models and measurements

Check occurrence uniqueness, duplicate signals, revision activation, disable, task ownership, restart, and uncertain effects with the required formal models. Mutate the occurrence key or ownership fence and retain the failing trace. Bind selected executable admission guards to exact model and code revisions. A model report cannot establish that an external mailbox or operating system works.

Measure scan duration, pending queue growth, dispatch delay, fairness, retries, database use, CPU, and retained memory under declared workloads. Include idle and busy schedules, slow providers, offline harnesses, restarts, and cancelled observers. Report limits and missed work. No capacity, latency, or cross-platform delivery claim has been measured by this authored plan.
