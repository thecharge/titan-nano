# Generated documentation and dashboard reference

## Required change

V2 now adopts the complete scratch-pad end-to-end delivery flow and generates every delivered documentation page from checked scenarios and source inputs. This supersedes the earlier requirement to maintain documentation separately from end-to-end generation. OpenSpec requirements, scenario narratives, and reviewed explanation templates remain authoring inputs. Generated documentation cannot describe unimplemented plans as observed behavior.

The dashboard follows the public sndv.xyz blog's visual language and gains reusable operational components. This includes navigation, filters, paginated tables, status badges, timelines, evidence details, and explicit unavailable or stale states. MCP remains the required authoring surface. Dashboard reads do not introduce new mutation authority.

Reader: a developer implementing or reviewing this revision. Purpose: trace the requested flow and visual direction to inspected sources and distinguish measurements from future acceptance work.

## Inspected sibling sources

The scratch-pad reference commit was `8526a1950e94f33589ec86aa51626cd666b41a8d`. The sndv.xyz reference commit was `0d35c302c1cc28f0cfa893dc1cf4a3537c09887f`. These identify repository commits, not a claim that either working tree was clean or its full verification ran. The sibling files were inspected without modification.

| Source                                                          | Observed behavior or design                                                                                | V2 requirement                                                          |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `scratch-pad/testing/packages/recorder/README.md`               | Scenarios execute HTTP and MCP checks before producing documentation                                       | Record asserted outcomes rather than prose-only success claims          |
| `scratch-pad/testing/packages/recorder/src/record.ts`           | The recorder checks all required results before writing a batch of pages                                   | Stage the whole output and prevent promotion after any required failure |
| `scratch-pad/testing/packages/recorder/src/runner.ts`           | Scenario execution resolves prior responses and checks transport outcomes                                  | Retain stateful authoring, campaign, and recovery walkthroughs          |
| `scratch-pad/testing/packages/recorder/src/scrub.ts`            | A separate scrubber transforms secret-shaped values                                                        | Exclude credentials at capture, scrub output, and scan generated assets |
| `scratch-pad/docs/testing.md`                                   | Packaged clients, proxy protocols, browser checks, and generated reports form the delivery flow            | Cover real Docker ingress, PostgreSQL, packaged consumers, and browsers |
| `scratch-pad/docs/running-verify.md`                            | Full verification includes documentation production and browser acceptance                                 | Run all required phases in the local Docker release gate                |
| `sndv.xyz/AGENTS.md`                                            | The approved blog uses orange, charcoal, and light grey                                                    | Use that public palette instead of Titan's current green accents        |
| `sndv.xyz/packages/config/tailwind/tokens.css`                  | Semantic light and dark colors, fluid type, spacing, focus, and motion tokens                              | Maintain a local versioned token set with source provenance             |
| `sndv.xyz/apps/web/src/app/globals.css`                         | Blog headings, article rows, topic filters, metadata, and responsive navigation define the visual language | Adapt hierarchy, filter treatment, and spacing to operational views     |
| `sndv.xyz/apps/web/src/components/blog-list.tsx`                | Lists include headings, topic filters, empty results, and pagination                                       | Build bounded reusable list views with explicit component states        |
| `sndv.xyz/apps/web/src/components/post-card.tsx`                | Structured rows separate metadata, title, description, and linked topics                                   | Give operational rows a readable metadata and evidence hierarchy        |
| `sndv.xyz/packages/ui/src/components/card.tsx` and `button.tsx` | Shared components use semantic tokens and interaction variants                                             | Build local component primitives without copying Next.js dependencies   |
| `sndv.xyz/docs/PRIVACY-AND-FONTS.md`                            | Public font choices and notices are separate from private CV assets                                        | Use only licensed public fonts and public-safe fixtures                 |

The sibling recorder still has legacy SQLite paths in its implementation. Titan adopts its checked production flow, not that storage implementation or its Podman-specific setup. The user's all-document requirement extends the producer manifest to every delivered README, reference, guide, and report.

## Public design tokens

These values were read from the blog's token source.

| Role              | Light mode | Dark mode |
| ----------------- | ---------- | --------- |
| Background        | `#f3f5f6`  | `#2b2b2b` |
| Surface           | `#ffffff`  | `#333333` |
| Muted surface     | `#e7e9e9`  | `#3d3d3d` |
| Border            | `#d3d6d5`  | `#666666` |
| Main text         | `#2b2b2b`  | `#f3f5f6` |
| Muted text        | `#5c6060`  | `#d3d6d5` |
| Accent background | `#f8bb5c`  | `#f8bb5c` |
| Text on accent    | `#2b2b2b`  | `#2b2b2b` |
| Accent text       | `#805000`  | `#f8bb5c` |

The public typography uses Inter for body text, Bricolage Grotesque for headings, and a device monospace stack for code and compact labels. Font assets and notices must be local and versioned before acceptance screenshots are recorded. Private CV contacts, files, licensed private fonts, article images, and hosting configuration are outside this reuse.

Adaptation keeps information readable at dashboard density. Oversized blog headings and decorative transformations are not required for operational screens. The component system uses one palette across dashboard and generated documentation, including focus and reduced-motion behavior.

## Executed palette experiment

Ran [the contrast probe](probes/palette-contrast.py) with Python's standard library. The process exited with status zero and all assertions passed. It calculates relative luminance and evaluates the unrounded contrast ratio against the ordinary-text threshold. The display values below are rounded measurements; the probe retains full precision in its output.

```bash
python3 -I openspec/changes/pivot-to-shared-swarm-service-v2/research/probes/palette-contrast.py
```

| Pair                           | Measured ratio | Ordinary-text result |
| ------------------------------ | -------------- | -------------------- |
| Charcoal on light grey         | 12.95:1        | Pass                 |
| Light grey on charcoal         | 12.95:1        | Pass                 |
| Charcoal on orange             | 8.26:1         | Pass                 |
| Dark accent text on light grey | 6.26:1         | Pass                 |
| Orange on charcoal             | 8.26:1         | Pass                 |
| Orange on light grey           | 1.57:1         | Fail                 |

This establishes that orange cannot serve as ordinary text on the light background. It does not establish that the current or future dashboard meets accessibility requirements. Actual component states, focus, text sizes, overlays, and browser behavior still require acceptance.

## Primary sources and visual limits

- [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) gives the ordinary-text minimum of 4.5:1 and explains that threshold comparisons cannot round upward. The token probe uses that minimum without claiming a complete accessibility audit.
- [Playwright visual comparisons](https://playwright.dev/docs/test-snapshots) describes screenshot comparison and environment-dependent rendering. Titan therefore needs pinned browser and font environments, reviewed baselines, and separate actual host acceptance.

No live blog page or rendered Titan redesign was inspected during this source assessment. The visual requirements come from the public source files. Screenshots, interaction results, and final appearance remain implementation evidence to collect.

## Delivery checks still required

- Complete every registered document producer and link it to passing scenario evidence.
- Exercise HTTP, MCP, packaged CLI and SDK clients, dashboard browsers, and documentation browsers through the real Docker ingress.
- Test protocol negotiation, certificate verification, negative permissions, restart, proof failures, and interrupted documentation generation.
- Generate the complete documentation version in staging and promote nothing after failed tests or unsafe output.
- Reject uncovered documents, stale generated files, manual output edits, and normalization that hides a changed outcome.
- Record browser interaction and visual results for the redesigned components, then generate the dashboard guide from that same evidence.
- Retain actual Mac, Windows, and Linux acceptance results before claiming those platforms ready.

This revision changes the OpenSpec contract and task plan. It does not implement the recorder, redesigned dashboard, or Docker acceptance stack.

## Revision verification record

- Strict OpenSpec validation passed. Proposal, design, specs, and tasks are complete as planning artifacts.
- The repository specification checker reported 69 files with zero plain-language findings and zero specification errors across discovered changes.
- This change contains 13 capabilities, 64 requirements, 129 scenarios, and 87 pending implementation tasks.
- All 52 earlier requirement names and 105 earlier scenario names remain present.
- Every scenario has one matching pending acceptance-map row with a valid task owner.
- Separate plain-language checking of the development rules and three research documents reported four files and zero findings.
- Repository documentation checking reported 87 files and zero findings. Links and heading targets passed.
- Scoped spelling reported 24 files and zero issues. The project dictionary now recognizes the sibling's proper name, `sndv`.
- The dictionary configuration and its source constants both contain that name. Schema ownership and focused formatting checks passed.
- Pinned document formatting passed after using a writable temporary cache. The first formatting attempt reported an unwritable default cache; its changes were checked again successfully.
- Git index and unrelated tracked changes match the captured pre-revision fingerprints. The dictionary additions were separately checked as the only extra edits.
- Tracked diff whitespace checking passed. No implementation task was marked complete.

These are specification and document checks. No v2 Docker build, recorder execution, dashboard browser run, live visual review, formal service proof, Mac acceptance, or Windows acceptance ran. The changes remain local and uncommitted. No push, deployment, GitHub Actions run, or paid inference occurred.

The later [language and MCP revision](language-and-mcp-skills.md) extends the documentation rules and skill contract. Its verification record contains the current counts.
