#!/usr/bin/env bash
# PreToolUse guard for Bash. Exit 2 = block (reason on stderr), 0 = allow.
#
# Best effort, not a full shell parser: the command is split into simple
# commands (on ; & | && || newlines, ( ), $( ), backticks), wrappers such as
# sudo, env, xargs, nice, timeout, VAR=x prefixes and loop keywords are peeled
# off, and each simple command is checked. bash/sh -c, eval and find -exec
# are checked recursively. Heredoc bodies are ignored unless they are fed to
# a shell. Permission deny rules in .claude/settings.json are the other layer.
#
# Writes to protected config (.claude/settings*.json, .claude/hooks/**,
# .mcp.json, lefthook.yml, lefthook-local.*, .github/**) are blocked too:
# Bash would change them without the Edit ask rule's prompt. Covered forms:
# redirects (> >> &> 2> >| <>), tee, cp, mv, install, ln, dd of=, sed -i,
# perl -i, truncate, chmod/chown/chgrp. Reads stay allowed. Not covered: paths
# hidden in variables, relative paths after a cd, and other programs that
# write files (python -c, node -e, rm, touch, git checkout -- <file>).

if ! command -v jq >/dev/null 2>&1; then
  echo "guard-bash: jq is not installed, so this call is blocked. Install jq (apt-get install jq / brew install jq)." >&2
  exit 2
fi

HOOK_DIR=${BASH_SOURCE[0]%/*}
# shellcheck source=env-names.sh
source "$HOOK_DIR/env-names.sh"

block() {
  echo "guard-bash: blocked: $1. If this is really needed, ask the user to run it." >&2
  exit 2
}

lower() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]'; }

# --- protected config paths ------------------------------------------------------
block_config() { # <form> <path>
  echo "guard-bash: blocked: $1 writes to protected config $2. Edit this file with the Edit tool so the user is asked." >&2
  exit 2
}

PROTECTED_RE='(^|/)(\.claude/(settings\.json|settings\.local\.json|hooks(/.*)?)|\.mcp\.json|lefthook\.yml|lefthook-local\.[^/]*|\.github(/.*)?)$'
PROTECTED_SAMPLES=(.claude/settings.json .claude/settings.local.json .claude/hooks .claude/hooks/guard-bash.sh .mcp.json lefthook.yml lefthook-local.yml .github .github/workflows/ci.yml)
# A directory that holds protected files: moving or re-moding it changes them.
PARENT_RE='(^|/)\.claude$'
PARENT_SAMPLES=(.claude)

# normalize_path <path>: drops "." and empty parts and resolves "..".
normalize_path() {
  local p=$1 part abs=0 n
  local -a parts=() stack=()
  [[ $p == /* ]] && abs=1
  IFS=/ read -r -a parts <<<"$p"
  for part in "${parts[@]}"; do
    n=${#stack[@]}
    case $part in
      '' | .) ;;
      ..)
        if ((n)) && [[ ${stack[n - 1]} != .. ]]; then
          unset "stack[$((n - 1))]"
        elif ((!abs)); then
          stack+=("..")
        fi
        ;;
      *) stack+=("$part") ;;
    esac
  done
  local IFS=/
  p="${stack[*]}"
  ((abs)) && p=/$p
  printf '%s' "${p:-.}"
}

# path_matches <path> <regex> <samples...>: the path matches the regex, or,
# for a glob, the glob matches one of the sample paths. A glob is tried whole
# and from every later component that has no glob characters of its own.
path_matches() {
  local p re=$2 cand s hit=1
  p=$(normalize_path "$1")
  shift 2
  shopt -s nocasematch
  if [[ $p != *[*?[]* ]]; then
    [[ $p =~ $re ]] && hit=0
  else
    cand=$p
    while ((hit)); do
      if [[ $cand == "$p" || ${cand%%/*} != *[*?[]* ]]; then
        for s in "$@"; do
          # shellcheck disable=SC2053 # $cand is a glob on purpose
          [[ $s == $cand ]] && hit=0
        done
      fi
      [[ $cand == */* ]] || break
      cand=${cand#*/}
    done
  fi
  shopt -u nocasematch
  return $hit
}

# protected_path <path> <regex> <samples...>: also tries a relative path
# against the hook's cwd.
protected_path() {
  local p=$1
  shift
  [[ -n $p ]] || return 1
  path_matches "$p" "$@" && return 0
  [[ $p == /* || $p == '~'* || $p == '$'* ]] && return 1
  path_matches "$CWD/$p" "$@"
}

check_target() { # <form> <path>
  if protected_path "$2" "$PROTECTED_RE" "${PROTECTED_SAMPLES[@]}"; then
    block_config "$1" "$2"
  fi
  return 0
}

check_target_or_parent() { # <form> <path>
  check_target "$1" "$2"
  # Only the project's .claude: an absolute path elsewhere (/tmp/x/.claude)
  # is a copy, not the real one.
  if [[ $2 == /* && $2 != "$CWD"/* && $2 != "$CWD" ]]; then
    [[ -n ${CLAUDE_PROJECT_DIR:-} && $2 == "$CLAUDE_PROJECT_DIR"/* ]] || return 0
  fi
  if protected_path "$2" "$PARENT_RE" "${PARENT_SAMPLES[@]}"; then
    block_config "$1" "$2"
  fi
  return 0
}

# is_short_opt <token> — a single-dash option cluster such as -rf.
is_short_opt() { [[ $1 == -[!-]* ]]; }

# --- heredocs ----------------------------------------------------------------
# Drop heredoc bodies (commit messages, file contents) unless the heredoc is
# fed to a shell or eval, in which case the body is kept and checked.
strip_heredocs() {
  local out="" line delim="" dash=0 keep=0 cmp
  local re_start='(^|[^<])<<(-?)[[:space:]]*["'"'"'\\]?([A-Za-z_][A-Za-z0-9_]*)'
  local re_shell='(^|[^[:alnum:]_./-])(/[^[:space:]]*/)?(ba|z|da|k)?sh([[:space:]]|$)|(^|[[:space:];&|])(eval|source)([[:space:]]|$)'
  while IFS= read -r line || [[ -n $line ]]; do
    if [[ -n $delim ]]; then
      cmp=$line
      if ((dash)); then cmp=${cmp#"${cmp%%[!$'\t']*}"}; fi
      if [[ $cmp == "$delim" ]]; then
        delim=""
        continue
      fi
      ((keep)) && out+=$line$'\n'
      continue
    fi
    out+=$line$'\n'
    if [[ $line =~ $re_start ]]; then
      delim=${BASH_REMATCH[3]}
      dash=0
      [[ -n ${BASH_REMATCH[2]} ]] && dash=1
      keep=0
      [[ $line =~ $re_shell ]] && keep=1
    fi
  done <<<"$1"
  printf '%s' "$out"
}

# --- checks on the whole command ------------------------------------------------
check_whole() {
  local c=$1 tok
  local re_internal='\.git/+(\./+)*(config|hooks|info)([^[:alnum:]_.-]|\.worktree|$)'
  local re_wt_link='\.git/+worktrees/.*(gitdir|commondir|config)'
  local re_glob='\.git/[^[:space:]]*[*?[]'
  local re_redirect='>[[:space:]]*([^[:space:]]*/)?\.git([[:space:];&|)]|$)'
  local re_lefthook='(^|[^[:alnum:]_])(LEFTHOOK|HUSKY)=["'"'"']?(0|false)([^[:alnum:]_]|$)'
  shopt -s nocasematch
  if [[ $c =~ $re_internal ]]; then
    block "the command touches .git/config, .git/hooks or .git/info"
  fi
  if [[ $c =~ $re_wt_link ]]; then
    block "the command touches git worktree link files"
  fi
  if [[ $c =~ $re_glob ]]; then
    block "the command uses a glob inside .git"
  fi
  if [[ $c =~ $re_redirect ]] || [[ $c == *gitdir:* ]]; then
    block "the command rewrites a .git link file"
  fi
  if [[ $c == *core.hookspath* || $c == *core.fsmonitor* ]]; then
    block "changing core.hooksPath or core.fsmonitor skips or replaces git hooks"
  fi
  if [[ $c =~ $re_lefthook ]]; then
    block "LEFTHOOK=0 / LEFTHOOK=false skips git hooks"
  fi
  shopt -u nocasematch

  # Secret env files, by name or glob, anywhere in the command.
  while IFS= read -r tok; do
    [[ -n $tok ]] || continue
    tok=${tok//\\/}
    check_env_token "$tok"
    # Outside braces, a comma separates values (--files=a,.env).
    if [[ $tok != *[{}]* && $tok == *,* ]]; then
      local piece
      while IFS= read -r piece; do check_env_token "$piece"; done < <(printf '%s\n' "$tok" | tr ',' '\n')
    fi
  done < <(printf '%s\n' "$c" | tr " \t'\"=<>|;&()\`:" '\n')
}

check_env_token() {
  local tok=$1 base dir
  base=${tok##*/}
  [[ -n $base ]] || return 0
  case $base in
    *[eE][nN][vV]* | *[*?[]*) ;;
    *) return 0 ;;
  esac
  dir=$CWD
  [[ $tok == */* ]] && dir=${tok%/*}
  [[ $dir == /* ]] || dir="$CWD/$dir"
  if is_secret_env_name "$base" "$dir"; then
    block "the command touches a secret env file ($tok). Use .env.example for variable names"
  fi
}

# --- splitting into simple commands -------------------------------------------
# check_command <string>: checks command substitutions, then every simple
# command in the string.
check_command() {
  local s=$1 rest inner whole
  local re_sub='\$\(([^()]*)\)' re_tick='`([^`]*)`'

  rest=$s
  while [[ $rest =~ $re_sub ]]; do
    whole=${BASH_REMATCH[0]} inner=${BASH_REMATCH[1]}
    rest=${rest/"$whole"/ }
    check_command "$inner"
  done
  while [[ $rest =~ $re_tick ]]; do
    whole=${BASH_REMATCH[0]} inner=${BASH_REMATCH[1]}
    rest=${rest/"$whole"/ }
    check_command "$inner"
  done

  # redir=1: the next word is the target of an unquoted > redirect;
  # redir=2: of a < redirect (dropped from the args).
  local i=0 n=${#rest} c q="" tok="" have=0 prev="" next redir=0
  local -a cur=()
  while ((i < n)); do
    c=${rest:i:1}
    next=${rest:i+1:1}
    if [[ $q == "'" ]]; then
      if [[ $c == "'" ]]; then q=""; else tok+=$c; fi
    elif [[ $q == '"' ]]; then
      if [[ $c == '"' ]]; then
        q=""
      elif [[ $c == '\' && -n $next ]]; then
        i=$((i + 1))
        tok+=$next
      else
        tok+=$c
      fi
    else
      case $c in
        "'" | '"')
          q=$c
          have=1
          ;;
        '\')
          if [[ -n $next ]]; then
            i=$((i + 1))
            [[ $next != $'\n' ]] && tok+=$next
            have=1
          fi
          ;;
        ' ' | $'\t')
          _flush_word
          ;;
        '#')
          if ((have)) || [[ -n $tok ]]; then
            tok+=$c
          else
            # Comment: skip to the end of the line.
            while ((i + 1 < n)) && [[ ${rest:i+1:1} != $'\n' ]]; do i=$((i + 1)); done
          fi
          ;;
        '>')
          # >  >>  >|  >&  (and &> 2> via the word before it)
          _start_redirect
          case $next in '>' | '|' | '&') i=$((i + 1)) ;; esac
          ;;
        '<')
          if [[ $next == '>' ]]; then # <> opens the file read-write
            _start_redirect
            i=$((i + 1))
          elif [[ $next == '<' || $prev == '<' ]]; then # heredoc, here-string
            tok+=$c
          else
            # < file / <&n: an input, not an argument of the command.
            _start_redirect
            redir=2
            [[ $next == '&' ]] && i=$((i + 1))
          fi
          ;;
        '&')
          if [[ $prev == '<' || $next == '>' ]]; then
            tok+=$c
          else
            _flush_word
            _end_simple
          fi
          ;;
        $'\n' | ';' | '|' | '(' | ')')
          _flush_word
          _end_simple
          ;;
        *)
          tok+=$c
          ;;
      esac
    fi
    prev=$c
    i=$((i + 1))
  done
  _flush_word
  _end_simple
  return 0
}

# Helpers for check_command's loop; they use its local tok, have, redir, cur.
_flush_word() {
  if ((have)) || [[ -n $tok ]]; then
    if ((redir == 1)); then
      redir=0
      check_target "a redirect (>)" "$tok"
    elif ((redir == 2)); then
      redir=0 # input file: read only
    else
      cur+=("$tok")
    fi
  fi
  tok="" have=0
}

_start_redirect() {
  # An unquoted fd number (2>), {name}> or & (&>) is part of the operator.
  if ((!have)) && [[ $tok =~ ^([0-9]*|\{[A-Za-z_][A-Za-z0-9_]*\}|\&)$ ]]; then
    tok=""
  else
    _flush_word
  fi
  tok="" have=0 redir=1
}

_end_simple() {
  redir=0
  ((${#cur[@]})) && check_simple "${cur[@]}"
  cur=()
}

# --- one simple command ---------------------------------------------------------
check_simple() {
  local -a t=("$@")
  local w x takes_arg

  # Peel off assignments, keywords and wrapper commands.
  while ((${#t[@]})); do
    w=${t[0]}
    case $w in
      do | then | else | elif | if | while | until | '!' | '{' | '}' | time | nohup | command | builtin | exec | setsid)
        t=("${t[@]:1}")
        continue
        ;;
    esac
    if [[ $w =~ ^[A-Za-z_][A-Za-z0-9_]*= ]]; then
      t=("${t[@]:1}")
      continue
    fi
    case ${w##*/} in
      sudo | doas) takes_arg=' -u -g -C -D -h -p -r -t -U -T ' ;;
      env) takes_arg=' -u -C -S ' ;;
      xargs) takes_arg=' -I -n -L -P -d -E -s -a ' ;;
      nice) takes_arg=' -n ' ;;
      ionice) takes_arg=' -c -n -p ' ;;
      stdbuf) takes_arg=' -i -o -e ' ;;
      timeout) takes_arg=' -s -k ' ;;
      *) break ;;
    esac
    local wrapper=${w##*/}
    t=("${t[@]:1}")
    while ((${#t[@]})); do
      x=${t[0]}
      if [[ $x == -- ]]; then
        t=("${t[@]:1}")
        break
      fi
      if [[ $wrapper == env && $x =~ ^[A-Za-z_][A-Za-z0-9_]*= ]]; then
        t=("${t[@]:1}")
        continue
      fi
      [[ $x == -* ]] || break
      if [[ $wrapper == env && ($x == -S || $x == --split-string) ]]; then
        check_command "${t[1]}"
      fi
      if [[ $takes_arg == *" $x "* ]]; then
        t=("${t[@]:2}")
      else
        t=("${t[@]:1}")
      fi
    done
    if [[ $wrapper == timeout && ${#t[@]} -gt 0 ]]; then
      t=("${t[@]:1}") # the duration
    fi
  done
  ((${#t[@]})) || return 0

  local cmd=${t[0]##*/}
  case $cmd in
    rm) check_rm "${t[@]:1}" ;;
    find) check_find "${t[@]:1}" ;;
    git) check_git "${t[@]:1}" ;;
    bash | sh | zsh | dash | ksh)
      local k
      for ((k = 1; k < ${#t[@]}; k++)); do
        if [[ ${t[k]} =~ ^-[a-zA-Z]*c[a-zA-Z]*$ ]]; then
          check_command "${t[k + 1]}"
          break
        fi
      done
      ;;
    eval) check_command "${t[*]:1}" ;;
    tee) check_each tee ' ' check_target "${t[@]:1}" ;;
    truncate) check_each truncate ' -s -r -o ' check_target "${t[@]:1}" ;;
    chmod | chown | chgrp) check_each "$cmd" ' ' check_target_or_parent "${t[@]:1}" ;;
    cp | mv | ln) check_copy_like "$cmd" ' -t -S ' "${t[@]:1}" ;;
    install) check_copy_like install ' -t -S -m -o -g ' "${t[@]:1}" ;;
    dd)
      for x in "${t[@]:1}"; do
        [[ $x == of=* ]] && check_target "dd of=" "${x#of=}"
      done
      ;;
    sed) check_sed "${t[@]:1}" ;;
    perl) check_perl "${t[@]:1}" ;;
  esac
  return 0
}

# collect_positionals <options-that-take-a-value> <args...>: fills POS with the
# args that are not options. A short option in the list takes the rest of its
# cluster or the next arg; long options are skipped on their own.
collect_positionals() {
  local with_arg=$1 x k skip=0 endopts=0
  shift
  POS=()
  for x in "$@"; do
    if ((skip)); then
      skip=0
      continue
    fi
    if ((!endopts)); then
      case $x in
        --)
          endopts=1
          continue
          ;;
        --*) continue ;;
        -?*)
          for ((k = 1; k < ${#x}; k++)); do
            if [[ $with_arg == *" -${x:k:1} "* ]]; then
              ((k == ${#x} - 1)) && skip=1
              break
            fi
          done
          continue
          ;;
      esac
    fi
    POS+=("$x")
  done
}

# check_each <cmd> <options-with-value> <checker> <args...>: every positional
# arg is a file the command writes (tee, truncate, chmod...).
check_each() {
  local cmd=$1 with_arg=$2 checker=$3 x
  shift 3
  collect_positionals "$with_arg" "$@"
  for x in ${POS[@]+"${POS[@]}"}; do "$checker" "$cmd" "$x"; done
  return 0
}

# cp / mv / ln / install: the destination (last arg or -t DIR), DIR/<name of
# each source>, every source for mv (moving it away changes it) and every
# source for ln (a link to it would let a later write go through the link).
check_copy_like() {
  local cmd=$1 with_arg=$2 x k j ch tdir="" dirs=0 dest="" src base n
  shift 2
  local -a a=("$@") srcs=()
  for ((k = 0; k < ${#a[@]}; k++)); do
    x=${a[k]}
    case $x in
      --) break ;;
      --target-directory=*) tdir=${x#*=} ;;
      --target-directory) tdir=${a[k + 1]} ;;
      --directory) [[ $cmd == install ]] && dirs=1 ;;
      --*) ;;
      -?*)
        for ((j = 1; j < ${#x}; j++)); do
          ch=${x:j:1}
          if [[ $ch == t ]]; then
            if ((j < ${#x} - 1)); then tdir=${x:j+1}; else tdir=${a[k + 1]}; fi
            break
          fi
          [[ $cmd == install && $ch == d ]] && dirs=1
          [[ $with_arg == *" -$ch "* ]] && break
        done
        ;;
    esac
  done
  collect_positionals "$with_arg" "$@"
  n=${#POS[@]}
  if ((dirs)); then
    for x in ${POS[@]+"${POS[@]}"}; do check_target_or_parent "install -d" "$x"; done
    return 0
  fi
  if [[ -n $tdir ]]; then
    dest=$tdir
    srcs=(${POS[@]+"${POS[@]}"})
  elif ((n >= 2)); then
    dest=${POS[n - 1]}
    srcs=("${POS[@]:0:n-1}")
  elif ((n == 1)) && [[ $cmd == ln ]]; then
    # ln TARGET makes ./<name of TARGET>
    srcs=("${POS[0]}")
    dest=.
  else
    return 0
  fi
  check_target "$cmd" "$dest"
  for src in ${srcs[@]+"${srcs[@]}"}; do
    base=${src%/}
    base=${base##*/}
    [[ -n $base ]] && check_target_or_parent "$cmd" "${dest%/}/$base"
    [[ $cmd == mv ]] && check_target_or_parent mv "$src"
    [[ $cmd == ln ]] && check_target "ln (a link to it)" "$src"
  done
  return 0
}

# sed -i / --in-place: the args after the script are the files it rewrites.
check_sed() {
  local x k ch inplace=0 skip=0 script=0
  local -a files=()
  for x in "$@"; do
    if ((skip)); then
      skip=0
      continue
    fi
    case $x in
      --in-place | --in-place=*) inplace=1 ;;
      --expression=* | --file=*) script=1 ;;
      --expression | --file)
        script=1
        skip=1
        ;;
      --*) ;;
      -?*)
        for ((k = 1; k < ${#x}; k++)); do
          ch=${x:k:1}
          case $ch in
            i)
              inplace=1 # the rest of the cluster is the backup suffix
              break
              ;;
            e | f | l)
              [[ $ch != l ]] && script=1
              ((k == ${#x} - 1)) && skip=1
              break
              ;;
          esac
        done
        ;;
      *) files+=("$x") ;;
    esac
  done
  ((inplace)) || return 0
  # Without -e/-f the first positional is the script (BSD -i '' adds one more).
  ((script)) || files=("${files[@]:1}")
  for x in ${files[@]+"${files[@]}"}; do check_target "sed -i" "$x"; done
  return 0
}

# perl -i: the args after the script are the files it rewrites.
check_perl() {
  local x k ch inplace=0 skip=0 script=0
  local -a files=()
  for x in "$@"; do
    if ((skip)); then
      skip=0
      continue
    fi
    case $x in
      --) ;;
      -?*)
        for ((k = 1; k < ${#x}; k++)); do
          ch=${x:k:1}
          case $ch in
            i)
              inplace=1 # the rest of the cluster is the backup suffix
              break
              ;;
            e | E)
              script=1
              ((k == ${#x} - 1)) && skip=1
              break
              ;;
            M | m | I | x | d | D | C | V) break ;; # take the rest of the cluster
          esac
        done
        ;;
      *) files+=("$x") ;;
    esac
  done
  ((inplace)) || return 0
  ((script)) || files=("${files[@]:1}")
  for x in ${files[@]+"${files[@]}"}; do check_target "perl -i" "$x"; done
  return 0
}

check_rm() {
  local a recursive=0 force=0 endopts=0 norm
  local -a targets=()
  for a in "$@"; do
    if ((!endopts)) && [[ $a == -- ]]; then
      endopts=1
    elif ((!endopts)) && [[ $a == --* ]]; then
      [[ $a == --recursive ]] && recursive=1
      [[ $a == --force ]] && force=1
    elif ((!endopts)) && is_short_opt "$a"; then
      [[ $a == *[rR]* ]] && recursive=1
      [[ $a == *f* ]] && force=1
    else
      targets+=("$a")
    fi
  done
  ((recursive && force)) && block "rm -rf (recursive + force delete)"
  ((recursive)) || return 0
  for a in "${targets[@]}"; do
    norm=$a
    while [[ $norm == */ && $norm != / ]]; do norm=${norm%/}; done
    case $norm in
      . | .. | / | '~' | '*' | '.*' | '/*' | './*' | '~/*' | '../*' | '../..' | '$HOME' | '${HOME}' | '$HOME/*' | .git | */.git)
        block "rm -r on $a"
        ;;
    esac
  done
  return 0
}

check_find() {
  local -a a=("$@") sub
  local i j
  for ((i = 0; i < ${#a[@]}; i++)); do
    case ${a[i]} in
      -delete) block "find -delete" ;;
      -exec | -execdir | -ok | -okdir)
        sub=()
        for ((j = i + 1; j < ${#a[@]}; j++)); do
          [[ ${a[j]} == ';' || ${a[j]} == '+' ]] && break
          sub+=("${a[j]}")
        done
        ((${#sub[@]})) && check_simple "${sub[@]}"
        i=$j
        ;;
    esac
  done
  return 0
}

# First argument that is not an option, from a list of args.
first_positional() {
  local a
  for a in "$@"; do
    [[ $a == -* ]] && continue
    printf '%s' "$a"
    return
  done
}

is_broad_pathspec() {
  case $1 in
    . | ./ | :/ | :/. | '*' | ':(top)' | ':(glob)*') return 0 ;;
  esac
  return 1
}

check_git() {
  local -a a=("$@")
  local i=0 n=${#a[@]} x key
  # Global options before the subcommand.
  while ((i < n)); do
    x=${a[i]}
    case $x in
      -C | --git-dir | --work-tree | --namespace | --super-prefix | --exec-path)
        i=$((i + 2))
        ;;
      -c | --config-env)
        key=$(lower "${a[i + 1]}")
        [[ $key == core.hookspath* || $key == core.fsmonitor* ]] && block "git -c $key"
        i=$((i + 2))
        ;;
      -c*)
        key=$(lower "${x#-c}")
        [[ $key == core.hookspath* || $key == core.fsmonitor* ]] && block "git -c $key"
        i=$((i + 1))
        ;;
      -*) i=$((i + 1)) ;;
      *) break ;;
    esac
  done
  ((i < n)) || return 0
  local sub=${a[i]}
  local -a r=("${a[@]:i+1}")

  for x in "${r[@]}"; do
    [[ $x == --no-verify ]] && block "--no-verify skips git hooks"
  done

  case $sub in
    push)
      for x in "${r[@]}"; do
        case $x in
          --force | --force-with-lease | --force-with-lease=* | --force-if-includes | --mirror) block "git push $x" ;;
          --*) ;;
          -*) [[ $x == *f* ]] && block "git push $x (force)" ;;
          +*) block "git push $x (force refspec)" ;;
        esac
      done
      ;;
    reset)
      for x in "${r[@]}"; do [[ $x == --hard ]] && block "git reset --hard"; done
      ;;
    clean)
      for x in "${r[@]}"; do
        [[ $x == --force ]] && block "git clean --force"
        is_short_opt "$x" && [[ $x == *f* ]] && block "git clean $x"
      done
      ;;
    checkout)
      local skip=0
      for x in "${r[@]}"; do
        if ((skip)); then skip=0; continue; fi
        case $x in
          --force) block "git checkout --force" ;;
          -b | -B | --orphan) skip=1 ;;
          --*) ;;
          -*) [[ $x == *f* ]] && block "git checkout $x (force)" ;;
          *) is_broad_pathspec "$x" && block "git checkout $x discards all changes" ;;
        esac
      done
      ;;
    restore)
      local staged=0 worktree=0 broad=0 skip=0
      for x in "${r[@]}"; do
        if ((skip)); then skip=0; continue; fi
        case $x in
          --staged) staged=1 ;;
          --worktree) worktree=1 ;;
          -s | --source) skip=1 ;;
          --*) ;;
          -*)
            [[ $x == *S* ]] && staged=1
            [[ $x == *W* ]] && worktree=1
            [[ $x == *s ]] && skip=1
            ;;
          *) is_broad_pathspec "$x" && broad=1 ;;
        esac
      done
      if ((broad)) && ((worktree || !staged)); then
        block "git restore on the whole worktree discards all changes"
      fi
      ;;
    switch)
      for x in "${r[@]}"; do
        case $x in
          --force | --discard-changes) block "git switch $x" ;;
          --*) ;;
          -*) [[ $x == *f* ]] && block "git switch $x (force)" ;;
        esac
      done
      ;;
    stash)
      case $(first_positional "${r[@]}") in
        clear | drop) block "git stash $(first_positional "${r[@]}")" ;;
      esac
      ;;
    branch)
      for x in "${r[@]}"; do
        case $x in
          --force) block "git branch --force" ;;
          --*) ;;
          -*) [[ $x == *[DMf]* ]] && block "git branch $x (force delete/move)" ;;
        esac
      done
      ;;
    update-ref)
      for x in "${r[@]}"; do [[ $x == -d || $x == --delete ]] && block "git update-ref -d"; done
      ;;
    filter-branch | filter-repo)
      block "git $sub rewrites history"
      ;;
    gc)
      for x in "${r[@]}"; do [[ $x == --prune || $x == --prune=* ]] && block "git gc $x"; done
      ;;
    reflog)
      case $(first_positional "${r[@]}") in
        expire | delete) block "git reflog $(first_positional "${r[@]}")" ;;
      esac
      ;;
    commit)
      check_git_commit "${r[@]}"
      ;;
    config)
      check_git_config "${r[@]}"
      ;;
    update-index)
      for x in "${r[@]}"; do [[ $x == --fsmonitor* ]] && block "git update-index $x"; done
      ;;
  esac
  return 0
}

check_git_commit() {
  local x skip=0 k ch
  for x in "$@"; do
    if ((skip)); then skip=0; continue; fi
    case $x in
      --message | --file | --author | --date | --reuse-message | --reedit-message | --fixup | --squash | --cleanup | --trailer | --template | --pathspec-from-file)
        skip=1
        ;;
      --*) ;;
      -*)
        for ((k = 1; k < ${#x}; k++)); do
          ch=${x:k:1}
          [[ $ch == n ]] && block "git commit -n skips git hooks"
          case $ch in
            m | F | C | c | t)
              ((k == ${#x} - 1)) && skip=1
              break
              ;;
          esac
        done
        ;;
    esac
  done
  return 0
}

# Reads (--get*, --list, a single key, `get`/`list`) are allowed; anything
# that could write is blocked.
check_git_config() {
  local x skip=0 read_mode=0 positionals=0
  case ${1:-} in
    get | list) return 0 ;;
  esac
  for x in "$@"; do
    if ((skip)); then skip=0; continue; fi
    case $x in
      --get | --get-all | --get-regexp | --get-urlmatch | --get-color | --get-colorbool | --list | -l)
        read_mode=1
        ;;
      --global | --system | --local | --worktree | --show-origin | --show-scope | --name-only | --null | -z | --includes | --no-includes | --bool | --int | --bool-or-int | --path | --expiry-date)
        ;;
      --file | -f | --blob | --type | --default)
        skip=1
        ;;
      --file=* | --blob=* | --type=* | --default=*) ;;
      -*)
        block "git config $x writes git config"
        ;;
      *)
        positionals=$((positionals + 1))
        ;;
    esac
  done
  if ((read_mode)); then
    ((positionals <= 3)) || block "git config with these arguments writes git config"
  else
    ((positionals <= 1)) || block "git config with a value writes git config"
  fi
  return 0
}

# --- main --------------------------------------------------------------------
input=$(cat)
COMMAND=$(jq -r '.tool_input.command // "" | tostring' <<<"$input" 2>/dev/null)
CWD=$(jq -r '.cwd // "."' <<<"$input" 2>/dev/null)
[[ -n $CWD ]] || CWD=.

[[ -n $COMMAND ]] || exit 0
stripped=$(strip_heredocs "$COMMAND")
check_whole "$stripped"
check_command "$stripped"
exit 0
