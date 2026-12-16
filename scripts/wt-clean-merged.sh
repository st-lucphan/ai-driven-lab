#!/usr/bin/env bash
set -euo pipefail

dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
current="$(git branch --show-current)"

git branch --merged main --format='%(refname:short)' --list 'feat/*' 'fix/*' 'chore/*' |
  while read -r b; do
    [[ "$b" == "$current" ]] && continue
    "$dir/wt-rm.sh" "$b" || echo "Skipped $b" >&2
  done
