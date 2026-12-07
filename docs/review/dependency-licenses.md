# Check dependency licenses

From the repository root, install the pinned packages. Then run the license check:

```sh
bun install --frozen-lockfile --ignore-scripts
bun run check:licenses
```

The check compares `THIRD_PARTY_NOTICES` with the installed runtime dependency graph and lock file. It also checks terms and retained text for installed build and test dependencies. Missing terms, unreviewed terms, missing license text, or stale notices return a failed result. The required staged gate runs this check too.

## Rebuild the notices

After a dependency change, regenerate the notices and inspect the diff:

```sh
bun run licenses:write
bun run check:licenses
```

The write command retains the installed runtime license text and a lock file hash. It normalizes line endings and trailing spaces. It still fails when terms or text need review. A new notice file does not approve its contents. Do not remove findings or change the allowed terms to make a release pass without review.

Server archives, SDK packages, plugins, and the container build include `LICENSE`, `NOTICE`, and `THIRD_PARTY_NOTICES`. A complete release also needs separate checks for Bun, PostgreSQL, system packages, fonts, and external harness terms. The package check does not cover all these components. It does not establish full legal compliance.

## Read failures

Each finding names a package and version. Check that version's original terms and retained files. Some packages offer a license choice. Keep the chosen terms and their duties in the review record. The version, declared terms, retained notices, and their hash must match `tooling/license-reviews.json`. Each record keeps a source link, the chosen terms, and duties for distribution. A package update or changed notice needs a new review. The check refuses unused review records too. Development tools that never ship in the product may be listed in `tooling/license-exceptions.json` with a reason. The check refuses stale entries and entries for packages that ship in the product.

Two packages declare terms but omit the full standard text in their archives. Their patches retain the standard MIT or Apache text and explain its source. These files are reference copies. They do not claim a recovered original grant. They do not invent an author or copyright year. Check these limits before distribution.

Missing text needs a checked original source or a stated reference copy. Never invent license terms from a package name or a related package.

Use the help command to see the accepted options:

```sh
bun run check:licenses --help
```

```mermaid
flowchart LR
  A[Install pinned packages] --> B[Check terms and notices]
  B --> C{Any findings?}
  C -->|Yes| D[Review and repair]
  D --> B
  C -->|No| E[Continue other release checks]
```

## Test results

Producer: `dependency-licenses`.

The scenario checked both command entry points and their help text. Unknown command arguments were refused by separate negative cases. These command checks do not approve any dependency license or establish full legal compliance.

Runtime: Bun 1.4.5.

Input SHA-256: `27e24e7bd751eb6ac3875e65c13c38577bedfa89274601907b21a7dbb693ee44`.

This output remains staged. The complete documentation gate has not passed.
