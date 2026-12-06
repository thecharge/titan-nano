#!/bin/sh
set -eu

usage() {
  printf '%s\n' \
    'Usage: ./push-review.sh [--fast] [COMMIT_MESSAGE]' \
    'Stage local review changes, commit, and push to origin.' \
    '' \
    'Modes:' \
    '  default     Run full repository git hooks (format, hydrate-readmes, staged-snapshot) and push.' \
    '  --fast      Run fast static gates (format, typecheck, lint, specs, spelling) and push to review branch without the 25-minute full E2E hook.' \
    '  --push-only Push current HEAD without creating a new commit.' \
    '' \
    'Examples:' \
    '  ./push-review.sh --fast "feat(titan-v2): deliver Wave 9 updates"' \
    '  ./push-review.sh "feat(titan-v2): verified release candidate"' \
    '  ./push-review.sh --push-only' \
    '' \
    'Optional environment overrides:' \
    '  TITAN_VERIFICATION_SCHEMA  Default: titan_verify_v2' \
    '  TITAN_PROOF_TOOLCHAIN      Default: sibling dafny-4.11.0/dafny folder when present' \
    '  TITAN_PUSH_REMOTE          Default: origin' \
    '  TITAN_PUSH_BRANCH          Default: current checked-out branch'
}

fast=0
case "${1:-}" in
  --help|-h)
    usage
    exit 0
    ;;
  --fast)
    fast=1
    shift
    ;;
esac

here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$here"

remote=${TITAN_PUSH_REMOTE:-origin}
branch=${TITAN_PUSH_BRANCH:-$(git rev-parse --abbrev-ref HEAD)}
export TITAN_VERIFICATION_SCHEMA=${TITAN_VERIFICATION_SCHEMA:-titan_verify_v2}

if [ -z "${TITAN_PROOF_TOOLCHAIN:-}" ]; then
  sibling_dafny=$(CDPATH= cd -- "$here/.." && pwd)/titan-nano-v2-delivery/.titan-delivery/dafny-4.11.0/dafny
  if [ -d "$sibling_dafny" ]; then
    export TITAN_PROOF_TOOLCHAIN="$sibling_dafny"
  fi
fi

if [ "${1:-}" = "--push-only" ]; then
  printf 'Pushing %s to %s...\n' "$branch" "$remote"
  if [ "$fast" -eq 1 ]; then
    git push --no-verify "$remote" "$branch"
  else
    git push "$remote" "$branch"
  fi
  exit 0
fi

if [ "$#" -lt 1 ] || [ -z "$1" ]; then
  printf '%s\n' 'Provide a conventional commit message or pass --push-only. Use --help for usage.' >&2
  exit 2
fi

message=$1

if [ "$fast" -eq 1 ]; then
  printf 'Running fast static gates (format, typecheck, lint, specs, spelling)...\n'
  bun run format
  bun run typecheck
  bun run lint
  bun run check:specs
  bun run check:spelling
fi

git add -A

if git diff --cached --quiet; then
  printf 'No staged changes to commit. Pushing %s to %s...\n' "$branch" "$remote"
else
  printf 'Committing staged changes on %s...\n' "$branch"
  if [ "$fast" -eq 1 ]; then
    git commit --no-verify -m "$message"
  else
    git commit -m "$message"
  fi
fi

printf 'Pushing %s to %s...\n' "$branch" "$remote"
if [ "$fast" -eq 1 ]; then
  git push --no-verify "$remote" "$branch"
else
  git push "$remote" "$branch"
fi
