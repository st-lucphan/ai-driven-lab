#!/usr/bin/env bash
set -euo pipefail

branch="${1:-}"
if [[ ! "$branch" =~ ^(feat|fix|chore)/[A-Z]+-[0-9]+-[a-z0-9-]+$ ]]; then
  echo "Usage: $0 <feat|fix|chore>/<TICKET>-<slug>  (e.g. feat/LAB-99-my-task)" >&2
  exit 1
fi

# Main worktree root (first entry), so this works from any worktree.
root="$(git worktree list --porcelain | awk 'NR==1{print substr($0,10)}')"
repo="$(basename "$root")"
path="$(dirname "$root")/${repo}--${branch//\//_}"

git -C "$root" worktree add -b "$branch" "$path" main

port=$((3001 + $(printf '%s' "$branch" | cksum | cut -d' ' -f1) % 99))
echo "PORT=${port}" > "$path/.env.local"

if [[ "${REMOTE_CONTAINERS:-}" == "true" || -f /.dockerenv ]]; then
  echo "Dev Container detected: skipping pnpm install"
else
  (cd "$path" && pnpm install --frozen-lockfile --prefer-offline)
fi

echo "Path: $path"
echo "Port: $port"
echo "Setup: ${SECONDS}s"
