#!/usr/bin/env bash
# Shared helpers for the guards: is a file name a secret env file?
# Source this file; it only defines functions.
#
# Secret:     .env and .env.* (case-insensitive)
# Not secret: .env.example, .env.sample, .env.template
# Globs (* ? [...]) are secret when they could expand to a secret name: they
# are matched against common secret names and against real files in a dir.

# Names a glob is tried against.
SECRET_ENV_SAMPLES=(
  .env .env.local .env.dev .env.development .env.prod .env.production
  .env.test .env.staging .env.qa .env.dev.local .env.development.local
  .env.prod.local .env.production.local .env.test.local .env.staging.local
)

# is_literal_secret_env_name <name> — no glob handling.
is_literal_secret_env_name() {
  local lower
  lower=$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]')
  case $lower in
    .env.example | .env.sample | .env.template) return 1 ;;
    .env | .env.*) return 0 ;;
  esac
  return 1
}

# expand_braces <word> — prints each brace expansion on its own line,
# e.g. .env{,.local} -> .env and .env.local. No eval.
expand_braces() {
  local word=$1 re='^(.*)\{([^{}]*,[^{}]*)\}(.*)$' pre body post alt
  if [[ $word =~ $re ]]; then
    pre=${BASH_REMATCH[1]} body=${BASH_REMATCH[2]} post=${BASH_REMATCH[3]}
    while :; do
      alt=${body%%,*}
      expand_braces "$pre$alt$post"
      [[ $body == *,* ]] || break
      body=${body#*,}
    done
  else
    printf '%s\n' "$word"
  fi
}

# is_secret_env_name <basename> [dir] — exit 0 if secret, 1 if not.
# [dir] is where a glob is expanded against real files (default: .).
is_secret_env_name() {
  local name=$1 dir=${2:-.} word sample
  [[ -n $name ]] || return 1
  while IFS= read -r word; do
    word=${word##*/}
    [[ -n $word ]] || continue
    case $word in
      *[*?[]*)
        # A shell glob only matches dotfiles when it starts with a literal dot.
        [[ $word == .* ]] || continue
        for sample in "${SECRET_ENV_SAMPLES[@]}"; do
          if (shopt -s nocasematch; [[ $sample == $word ]]); then
            return 0
          fi
        done
        if [[ -d $dir ]] && (
          shopt -s nullglob nocaseglob
          cd "$dir" || exit 1
          for f in $word; do
            is_literal_secret_env_name "$f" && exit 0
          done
          exit 1
        ); then
          return 0
        fi
        ;;
      *)
        is_literal_secret_env_name "$word" && return 0
        ;;
    esac
  done < <(expand_braces "$name")
  return 1
}
