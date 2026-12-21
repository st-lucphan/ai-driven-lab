#!/usr/bin/env bash
# PreToolUse guard for Read and Grep: blocks secret env files given as
# file_path, path or glob. Exit 2 = block (reason on stderr), 0 = allow.

if ! command -v jq >/dev/null 2>&1; then
  echo "guard-files: jq is not installed, so this call is blocked. Install jq (apt-get install jq / brew install jq)." >&2
  exit 2
fi

HOOK_DIR=${BASH_SOURCE[0]%/*}
# shellcheck source=env-names.sh
source "$HOOK_DIR/env-names.sh"

input=$(cat)
cwd=$(jq -r '.cwd // "."' <<<"$input" 2>/dev/null)

while IFS= read -r value; do
  [[ -n $value ]] || continue
  dir=$cwd
  [[ $value == */* ]] && dir=${value%/*}
  [[ $dir == /* ]] || dir="$cwd/$dir"
  if is_secret_env_name "${value##*/}" "$dir"; then
    echo "guard-files: blocked access to a secret env file ($value). Use .env.example for variable names." >&2
    exit 2
  fi
done < <(jq -r '.tool_input // {} | (.file_path, .path, .glob) | select(type == "string")' <<<"$input" 2>/dev/null)

exit 0
