# Chain APIs, external MCP servers, scripts, and templates

Titan workflows can mix API components, external JSON-RPC 2.0 MCP servers, scripts, message templates, and harness skills in one dependency graph.

## Build a chained workflow

1. Open **Components** to save each HTTP API or external MCP server with its declared routes and timeouts.
2. Open **Scripts** and **Templates** to save any data transformation script or output report template.
3. Open **Workflows** and add each step in the Workflow Studio.
4. Pick the step kind (`API or MCP component`, `Saved script`, `Message template`, or `Harness skill step`), select its saved item, and click upstream step pills to set execution order.
5. Map upstream outputs into downstream inputs with `key={{steps.<step_key>.output}}`.

## Run the automated chain

Open **Workflow runs**, start a run for your pinned workflow, and choose **Run automated chain steps** (or call `runs.execute_chain`).

Titan claims each ready automated step in topological order, maps upstream outputs, invokes the pinned API, MCP tool (`tools/call`), Bun script, or template, and records every step output durably.

## Test results

Producer: `composable-workflows`.

Titan executed 5 local HTTP APIs, 3 JSON-RPC 2.0 MCP servers, 1 Bun script, and 1 message template in topological order. Upstream step outputs flowed through inputMapping placeholders into downstream steps and the final report.

Runtime: Bun 1.4.5.

Input SHA-256: `fe9a560cacd3d9dba40f9c9d95ebc3b78d00fcdf94d71e63288890441d775145`.

This output remains staged. The complete documentation gate has not passed.
