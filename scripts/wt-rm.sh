#!/usr/bin/env bash
set -euo pipefail

branch="${1:-}"
if [[ ! "$branch" =~ ^(feat|fix|chore)/[A-Z]+-[0-9]+-[a-z0-9-]+$ ]]; then
  echo "Usage: $0 <feat|fix|chore>/<TICKET>-<slug>" >&2
  exit 1
fi

root="$(git worktree list --porcelain | awk 'NR==1{print substr($0,10)}')"
repo="$(basename "$root")"
path="$(dirname "$root")/${repo}--${branch//\//_}"

if [[ -d "$path" ]]; then
  git -C "$root" worktree remove --force "$path"
fi
git -C "$root" branch -D "$branch"
git -C "$root" worktree prune
echo "Removed $branch"
