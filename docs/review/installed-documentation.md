# Read guides from an installed Titan

Open **Documentation** in the dashboard. The server package includes checked guide text and images. You do not need the source repository to read them.

Each guide comes from a registered end-to-end test and an authored input. Titan checks the saved source and output hashes before showing it. Image bytes must match the guide's saved image hash. A missing or changed guide shows an unavailable notice. A missing or changed image returns no image.

Packaging requires every guide in the producer list. Missing files, changed text, duplicate guide records, and links to private files block packaging. A guide cannot use another guide's image check. Titan includes only the images used by checked guides. Inline images and Markdown image references use the same checks. Code examples do not add image files to the package.

```mermaid
flowchart LR
  Scenario[End-to-end test] --> Guide[Guide and saved hashes]
  Guide --> Package[Private server package]
  Package --> Install[Local installation]
  Install --> Check{Guide and image checks pass?}
  Check -->|Yes| Page[Read in the dashboard]
  Check -->|No| Unavailable[Show unavailable notice]
```

The local package contains one server bundle, its package record, license, and `documentation.json`. Local harness plugin files use the same guide data. The installer writes private files into the selected folder.

```shell
bun run test:prepare
bun run test
bun run build
bun run pack:preview
bun run install:preview dist/preview/titan-server-0.2.0-alpha.1.tgz /absolute/path/to/titan
bun /absolute/path/to/titan/main.js start /absolute/path/to/private-state
```

Keep the installation and private state paths separate. You can start the installed server from another working folder. Its guide data stays next to its server bundle. The private state folder keeps the server settings and data paths.

The guide data has an 8 MiB read limit. The package keeps an 8 MiB archive limit and an 8 MiB limit for each extracted file. Its total extracted size limit is 16 MiB to hold the server and guide images. The server shares one bounded guide cache and reloads it when the file timestamp or size changes. A failed read clears the cached result. A later request can retry without a server restart. Invalid guide data returns a server error and remains hidden.

The test command checks the complete guide package after tests and coverage pass. You can repeat this check with `bun run check:documentation-package`. Start the local test PostgreSQL database before running the suite. The preparation command checks the required database and browser tools.

Preview pages retain their staged status while the full release gate remains open. A guide hash proves that the saved bytes match. It does not grant release approval or prove who published a package. Signed rolling releases and automatic upgrades remain unfinished.

## Test results

Producer: `installed-documentation`.

The tests built and packed the real server, installed it in a private folder, and started it from an empty working folder. They removed the test source and staged guide folders before requesting documentation. The installed server rendered the checked guide, code highlighting, and test results. Its image bytes matched the saved image. Changed source text, changed output text, changed image bytes, and missing images were refused. A failed guide read returned a server error. A later request recovered after valid bytes were restored with the same timestamp and size. Project root aliases preserved guides. Linked source files and linked input folders did not copy private fixture bytes. Packaging refused missing, changed, duplicate, and linked guide inputs before replacing earlier archive and plugin files. Only images used by checked guides were included. Each image needed a matching record from the guide that used it. These are local fixture checks. They do not prove signed releases or automatic upgrades.

Runtime: Bun 1.4.5.

Input SHA-256: `3377b0a566b294b08832111dd0f15824afc6b57dd240f34b94d1333034697d05`.

This output remains staged. The complete documentation gate has not passed.
