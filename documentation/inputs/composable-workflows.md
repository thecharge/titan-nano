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

{{results}}
