#!/bin/sh
set -eu
case "${1:-}" in
  --help|-h)
    printf '%s\n' 'Usage: sh install.sh INSTALL_FOLDER' 'Build and install the local Titan plugin. Requires Bun 1.4.5 and Git.' 'Then run: bun INSTALL_FOLDER/main.ts bootstrap' 'Start it with: bun INSTALL_FOLDER/main.ts start' 'The installer does not change harness profiles or start background services.'
    exit 0 ;;
  ''|-*) printf '%s\n' 'Choose one new installation folder. Use --help for usage.' >&2; exit 2 ;;
esac
[ "$#" = 1 ] || { printf '%s\n' 'Choose one new installation folder.' >&2; exit 2; }
case "$1" in
  /*) target=$1 ;;
  *) target=$PWD/$1 ;;
esac
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
command -v bun >/dev/null 2>&1 || { printf '%s\n' 'Install Bun 1.4.5 before running this installer.' >&2; exit 2; }
command -v git >/dev/null 2>&1 || { printf '%s\n' 'Install Git before running this installer.' >&2; exit 2; }
[ "$(bun --version)" = 1.4.5 ] || { printf '%s\n' 'Use the pinned Bun version: 1.4.5.' >&2; exit 2; }
cd "$here"
bun install --frozen-lockfile --ignore-scripts
bun run build
bun run pack:preview
bun tooling/scripts/bootstrap-install.ts "$here/dist/preview/titan-server-0.2.0-alpha.1.tgz" "$target"
printf '%s\n' 'Installed Titan plugin and server. Prepare and start it with:'
printf '  bun "%s/main.ts" bootstrap\n  bun "%s/main.ts" start\n' "$target" "$target"
printf '%s\n' 'Connect a harness (claude, codex, antigravity, opencode, or t3code) with:'
printf '  bun "%s/main.ts" client-install <client> http://127.0.0.1:7733 <project-dir> <profile-dir>\n' "$target"
printf '%s\n' 'Load directly as a Claude Code plugin with:'
printf '  claude --plugin-dir "%s"\n' "$target"
