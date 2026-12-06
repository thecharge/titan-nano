# Run automations, schedules, triggers, and dead-letter recovery

Titan supports versioned automations backed by cron, interval, and one-shot schedules, event signals, isolated emulation, and dead-letter recovery.

## Create and enable an automation

1. Open **Automations** in the dashboard and open **New automation draft**.
2. Choose an action kind (`script`, `workflow`, `harness`, or `plugin`) and pick a target from the catalog list.
3. Save the disabled draft, open its detail page, and choose **Approve and enable automation**.

## Attach schedules and preview upcoming runs

1. Open **Attach cron or interval schedule** on the automation detail page.
2. Enter a cron expression (`0 9 * * 1-5`), an interval in seconds, or a one-shot UTC timestamp, plus an explicit IANA time zone.
3. Titan computes and displays the next local and UTC instants directly on each schedule card.
4. Use **Enable schedule**, **Admit due runs now**, **Fire signal**, and **Run checked test** to verify triggers and mocked boundaries.

## Replay failed jobs safely

Open **Recovery** in the dashboard to inspect dead-lettered jobs, review required grants and last errors, and replay authorized jobs cleanly.

## Test results

Producer: `automations-and-schedules`.

Verified cron, interval, and one-shot schedules with live local and UTC previews in the dashboard. Verified mocked email and harness-job trigger signals, isolated emulation, and pagination.

Runtime: Bun 1.4.5.

Input SHA-256: `de36ce87177d52e9d2675a3329a71c69b65252d95cc28dec4d18c4417c8c7e09`.

This output remains staged. The complete documentation gate has not passed.
