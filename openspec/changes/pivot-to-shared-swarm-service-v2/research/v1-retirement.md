# Retire the v1 harness

The owner requires v2 to replace the first runtime. The v2 review tree contains no v1 runner or harness package. The old workflow examples and scripted answer files have been removed from the product tree. The v2 client setup code remains. It connects Codex, Claude Code, Antigravity, OpenCode, and T3 Code to the same Titan MCP.

The review tree removes the unfinished v1 change and obsolete runtime files from the local Titan state folders. It keeps all 38 historical run archives and their audit records, including the index, checksums, and exported ledgers. Historical commits also remain in Git.

The obsolete local v1 skill, its Claude link, the command launcher, and seven installed v1 releases were removed. The current v2 connection skill remains. It reads skills from the v2 MCP catalog.

The owner instructed us to keep the three remaining archived changes and their baseline specifications. Links in the archives now point to the earlier commit where the removed v1 material remains available.

The obsolete Codex SDK patch and three Sandlock patch artifacts were removed and staged. Neither dependency appears in the current package manifests or lockfile. The Codex SDK patch registration was also removed. Current dependency patches remain intact.

The old user guides, screenshots, and saved self-development run were removed from the review tree. The development and preview guides now describe v2. The local installation skill covers Docker and Podman. The connection skill reads the current work instructions from the server.

The v2 server at port 7734 reported version 0.2.0-alpha.1 and ready status. It listed run and skill tools. It did not list release or upgrade tools. OpenSpec tasks 24.1 through 24.5 cover that missing release workflow.

The focused checks passed 18 tests across the container and client command files. The engine cases checked command plans for Docker and Podman. They did not run both engines. Installed client cases checked registration for Codex, Claude Code, and Antigravity in isolated profiles.

The v2 acceptance map governs release checks. The retirement checks cover cleanup and the recorded client commands.

V2 remains the only active product change. Its incomplete requirements still block release.
