# Plain language and MCP skills

## Required outcome

All project documentation uses ISO 24495-1:2023 plain language and ASD-STE100 Simplified Technical English. The rule includes authored OpenSpec, templates, generated pages, reports, and MCP skill and workflow instructions. Pin the STE issue, technical terms, permitted meanings, and review rules before implementation. Test required rules on authored inputs and generated output. Missing checks block promotion. Retain a reader review for meaning and usability alongside automated results.

Skills are capabilities of the same MCP service. A fresh client can discover, read, and author without a separate skill service or installed files. One operation definition feeds HTTP contracts, MCP tools, generated skill guidance, and checked documentation. Authored skills share that MCP catalog and cannot override operation schemas or grant authority.

Reader: a developer implementing or reviewing this revision. Purpose: trace the language standards and MCP design to primary sources and record verification limits.

## Standards and names

- [ISO 24495-1:2023](https://www.iso.org/standard/78907.html) defines principles and guidance for plain-language documents, including technical writing.
- The [official Simplified Technical English site](https://www.asd-ste100.org/) identifies the standard as ASD-STE100, Issue 9, dated 15 January 2025. The standard uses writing rules and controlled vocabulary for technical documentation.

The user called the second standard ANSI Simplified Technical English. This revision uses the official ASD-STE100 name. It does not invent an ANSI designation or claim ANSI certification. The exact STE issue and executable rule set remain an implementation gate. The current project checker enforces selected plain-language rules. It does not establish full STE compliance. Exact commands, API identifiers, source quotes, and legal text retain their original bytes with plain-language explanations where needed.

## Inspected sibling implementation

The reference is the sibling scratch-pad working tree. These files were read without modification.

| Source                                              | Observed behavior                                                            | Titan requirement                                      |
| --------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------ |
| `scratch-pad/AGENTS.md`                             | One capability definition feeds HTTP, MCP, a skill, and a documentation page | Use one registry for contracts and generated guidance  |
| `scratch-pad/apps/api/src/capabilities/skills.ts`   | Skill list and get are registered service capabilities                       | Keep discovery and retrieval inside the common service |
| `scratch-pad/packages/skill-protocol/src/source.ts` | A common source produces visible skills and file reads under identity checks | Enforce workspace and identity grants on every path    |
| `scratch-pad/packages/mcp-adapter/src/server.ts`    | The MCP server attaches the skills extension beside registered tools         | Offer skills through the same endpoint                 |

This is source evidence, not a successful sibling runtime or SDK compatibility test. Titan must test its own pinned SDK, native extension, and ordinary MCP tools. Fallback tools use the same skill source and return the same permitted revision and files. Generated operation guidance and authored skill revisions remain identifiable within that source. Optional exports are snapshots. They are unnecessary for normal MCP use and cannot replace current grants.

## Implementation checks still required

- Check all writing rules, technical terms, meanings, and reader review before claiming the complete language gate passes.
- Exercise a fresh MCP client without installed skill files.
- Compare native skill extension and ordinary tool discovery, reads, revisions, files, and digests.
- Reject stale generated guidance after an operation contract changes.
- Prove authored instructions cannot change operation schemas or authority.
- Reject protected names and content after membership revocation, including cached responses.

This revision changes planning artifacts and documentation rules. It does not implement a STE checker or the MCP skill service.

## Revision verification record

- Strict OpenSpec validation passed. Proposal, design, specs, and tasks are complete planning artifacts.
- The specification checker reported 69 files with zero plain-language findings and zero specification errors across discovered changes.
- This change contains 13 capabilities, 69 requirements, 139 scenarios, and 92 pending implementation tasks.
- All 64 earlier requirements and 129 earlier scenarios remain present by name.
- Every scenario has one matching pending acceptance row with a valid task owner.
- Separate plain-language checks of this report and the development rules reported two files and zero findings.
- Repository documentation checks reported 87 files and zero findings. Links and heading targets passed.
- Scoped spelling reported 23 files and zero issues. Pinned document formatting passed.
- The Git index and unrelated tracked edits match the captured pre-revision fingerprints.
- Tracked diff checking and whitespace review of all 24 change files found no whitespace errors.

These results verify the revised specification and selected text rules. They do not prove complete ISO or STE compliance. No STE vocabulary engine, MCP extension compatibility run, Docker acceptance, or dashboard browser run occurred. All implementation tasks remain pending. No commit, push, deployment, GitHub Actions run, or paid inference occurred.

The later [complete calibration contract](full-calibration.md) captures the full agreed product, native lifecycle, and current verification counts. Its runtime and identity decisions supersede earlier planning assumptions.
