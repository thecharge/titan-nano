# Check the lease rule

A lease sets a time limit on a harness claim. Titan checks the person, session, token, run state, and time before accepting a result.

The formal check proves required properties of the pure TypeScript lease decision. It does not prove the database or the complete service.

## Run the check

Install the Linux x64 release of [Dafny 4.11.0](https://github.com/dafny-lang/dafny/releases/tag/v4.11.0). The check requires the complete, unchanged tool folder.

```bash
bun run check:formal --toolchain /path/to/dafny
```

For commit and push checks, set the tool folder in your shell:

```bash
export TITAN_PROOF_TOOLCHAIN=/path/to/dafny
bun run check:formal
```

The command checks all tool files against a pinned release hash. A missing or changed tool fails the check. The normal hooks include this check. Cached hook results still require the checked tool files.

## Read the results

The command writes `.titan-delivery/formal/lease-result.json` only after every check passes. A new command removes an earlier result before it starts.

Each result records the tool exit code. This example shows selected report fields:

```json
{
  "version": 1,
  "baseline": { "code": 0 },
  "audit": { "code": 0 }
}
```

```mermaid
flowchart TD
  source[Read the TypeScript rule] --> translate[Translate allowed expressions]
  translate --> prove[Prove independent required properties]
  prove --> audit[Check for unchecked assumptions]
  audit --> weaken[Remove five required checks]
  weaken --> reject[Require proof failures]
  reject --> execute[Check unsafe inputs against built TypeScript]
  execute --> report[Save hashes and results]
```

The report includes the source, template, translator, runner, tool, and built check hashes. It retains each weakened rule and its solver output. A timeout, tool failure, or build failure does not count as a rejected rule.

The required properties also demand acceptance of valid inputs. A rule that rejects every claim cannot pass. Time values use exact integers, including values above the JavaScript safe integer range.

## Know the limits

The translator accepts a small set of pure expressions. Calls, ordinary number arithmetic, unknown fields, and extra statements fail the check.

The translator, compiler, solver, and local tool folder remain trusted. Hash checks do not stop another local process from changing tool files later. Solver output can contain invalid model values. The command separately checks concrete unsafe inputs against the original and weakened TypeScript functions.

Other hosts and container architectures remain untested. This bounded proof does not establish complete formal verification or full v2 delivery.

## Test results

Producer: `lease-formal-check`.

The public command proved the lease decision and found no audit warnings. Five weakened rules failed their required properties and produced solver model output. Built TypeScript checks rejected five unsafe inputs. Each weakened rule accepted its matching unsafe input. An input above the JavaScript safe integer range passed through exact BigInt checks. Lease source SHA-256: `3e486e0ab28b3fe757930f9ce87092502421e7583fbd6df41546ebd66d0e947f`. This check does not prove database transactions, distributed coordination, or the complete service.

Runtime: Bun 1.4.5.

Input SHA-256: `410436582363a6ec3638f5e11a8313e21de97cad102cfb6fbc4e773447bf7014`.

This output remains staged. The complete documentation gate has not passed.
