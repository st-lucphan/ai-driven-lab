#!/usr/bin/env bash
# Tests for the PreToolUse guards. Usage: bash .claude/hooks/test-guards.sh
# Each case builds the hook's JSON input with jq, pipes it to a guard and
# checks the exit code: 2 = blocked, 0 = allowed.

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
pass=0
fail=0
failed=()

command -v jq >/dev/null 2>&1 || {
  echo "test-guards: jq is required (install jq first)" >&2
  exit 1
}

report() { # <expected> <actual> <label>
  if [[ $1 == "$2" ]]; then
    pass=$((pass + 1))
  else
    fail=$((fail + 1))
    failed+=("expected $1, got $2: $3")
  fi
}

run_guard() { # <expected> <guard> <tool> <field> <value>
  local json code
  json=$(jq -nc --arg t "$3" --arg f "$4" --arg v "$5" \
    '{hook_event_name: "PreToolUse", cwd: "/nonexistent", tool_name: $t, tool_input: {($f): $v}}')
  # A guard that hangs fails the case (exit 124) instead of stalling the run.
  if command -v timeout >/dev/null 2>&1; then
    printf '%s' "$json" | timeout 10 "$DIR/$2" >/dev/null 2>&1
  else
    printf '%s' "$json" | "$DIR/$2" >/dev/null 2>&1
  fi
  code=$?
  report "$1" "$code" "$2 $3 $4=$5"
}

block_bash() { run_guard 2 guard-bash.sh Bash command "$1"; }
allow_bash() { run_guard 0 guard-bash.sh Bash command "$1"; }
block_read() { run_guard 2 guard-files.sh Read file_path "$1"; }
allow_read() { run_guard 0 guard-files.sh Read file_path "$1"; }
block_grep() { run_guard 2 guard-files.sh Grep "$1" "$2"; }
allow_grep() { run_guard 0 guard-files.sh Grep "$1" "$2"; }

# --- env-names.sh ----------------------------------------------------------
# shellcheck source=env-names.sh
source "$DIR/env-names.sh"
secret() { is_secret_env_name "$1" /nonexistent; report 0 $? "secret: $1"; }
not_secret() { is_secret_env_name "$1" /nonexistent; report 1 $? "not secret: $1"; }

secret .env
secret .env.local
secret .env.production
secret .env.development.local
secret .ENV
secret .Env.Local
secret '.en?.local'
secret '.env*'
secret '.[e]nv'
secret '.*'
not_secret .env.example
not_secret .env.sample
not_secret .env.template
not_secret .ENV.EXAMPLE
not_secret '.env.e*'
not_secret README.md
not_secret env
not_secret .envrc
not_secret '*.env'

# --- guard-files.sh ----------------------------------------------------------
block_read .env
block_read /work/app/.env.local
block_read .env.production.local
block_read .ENV.Local
block_read 'config/.en?.local'
allow_read .env.example
allow_read /work/app/.env.sample
allow_read .env.template
allow_read src/app/page.tsx
block_grep path .env
block_grep path /work/app/.env.test
block_grep glob '.env*'
block_grep glob '**/.en?.local'
block_grep glob '**/.env{,.local}'
allow_grep path src
allow_grep glob '*.ts'
allow_grep glob '**/.env.example'

# --- guard-bash.sh: rm / find ---------------------------------------------
block_bash 'rm -rf dist'
block_bash 'rm -fr dist'
block_bash 'rm -r -f dist'
block_bash 'rm -Rf dist'
block_bash 'rm dist -rf'
block_bash 'rm --recursive --force dist'
block_bash 'rm -r .'
block_bash 'rm -r ..'
block_bash 'rm -r /'
block_bash 'rm -r ~'
block_bash 'rm -r .git'
block_bash 'rm -r *'
block_bash 'rm -r ./'
block_bash 'rm -R ~/'
block_bash 'sudo rm -rf /tmp/x'
block_bash 'sudo -u root rm -rf /tmp/x'
block_bash 'env FOO=1 rm -rf x'
block_bash '/bin/rm -rf x'
block_bash '\rm -rf x'
block_bash 'FOO=1 BAR=2 rm -rf x'
block_bash 'find . -name x | xargs rm -rf'
block_bash 'find . -print0 | xargs -0 -I{} rm -rf {}'
block_bash 'for f in a b; do rm -rf "$f"; done'
block_bash 'while read -r f; do rm -r .; done < list.txt'
block_bash 'ls && rm -rf x'
block_bash 'find . -delete'
block_bash 'find . -name "*.tmp" -delete'
block_bash 'find . -name x -exec rm -rf {} \;'
block_bash 'bash -c "rm -rf x"'
block_bash "sh -c 'rm -rf x'"
block_bash 'echo $(rm -rf x)'
block_bash 'eval "rm -rf x"'
block_bash $'bash <<\'EOF\'\nrm -rf x\nEOF'
allow_bash 'rm one-file.ts'
allow_bash 'rm -f one-file.ts'
allow_bash 'rm -r build'
allow_bash 'find . -name "*.ts"'
allow_bash 'echo "rm -rf"'
allow_bash 'ls -la 2>&1 | head'

# --- guard-bash.sh: destructive git ------------------------------------------
block_bash 'git push --force'
block_bash 'git push -f origin feat/x'
block_bash 'git push -uf origin feat/x'
block_bash 'git push --force-with-lease'
block_bash 'git push --force-with-lease=main origin main'
block_bash 'git push origin +feat/x'
block_bash 'git -C /repo push -f'
block_bash 'git -c user.name=x push --force'
block_bash 'sudo git push --force'
block_bash 'git reset --hard'
block_bash 'git reset --hard HEAD~1'
block_bash 'git clean -f'
block_bash 'git clean -fd'
block_bash 'git clean --force'
block_bash 'git checkout -f'
block_bash 'git checkout -f main'
block_bash 'git checkout .'
block_bash 'git checkout -- .'
block_bash 'git restore .'
block_bash 'git restore -- .'
block_bash 'git restore --staged --worktree .'
block_bash 'git restore -SW .'
block_bash 'git restore --worktree .'
block_bash 'git switch -f main'
block_bash 'git switch --discard-changes main'
block_bash 'git stash clear'
block_bash 'git stash drop'
block_bash 'git stash drop stash@{0}'
block_bash 'git branch -D feat/x'
block_bash 'git branch -d -f feat/x'
block_bash 'git branch --delete --force feat/x'
block_bash 'git update-ref -d refs/heads/x'
block_bash 'git filter-branch --tree-filter x HEAD'
block_bash 'git filter-repo --path secret'
block_bash 'git gc --prune=now'
block_bash 'git gc --prune'
block_bash 'git reflog expire --expire=now --all'
block_bash 'git reflog delete HEAD@{1}'
allow_bash 'git status'
allow_bash 'git -C /repo status'
allow_bash 'git push origin feat/x'
allow_bash 'git push -u origin chore/LAB-52-agent-hooks'
allow_bash 'git branch -d feat/x'
allow_bash 'git reset --soft HEAD~1'
allow_bash 'git clean -n'
allow_bash 'git checkout -b feat/x'
allow_bash 'git checkout main'
allow_bash 'git restore --staged .'
allow_bash 'git restore --staged src/a.ts'
allow_bash 'git switch main'
allow_bash 'git stash'
allow_bash 'git stash pop'
allow_bash 'git gc'
allow_bash 'git log --oneline -5'

# --- guard-bash.sh: skipping hooks / git config --------------------------------
block_bash 'git commit --no-verify -m x'
block_bash 'git commit -n -m x'
block_bash 'git commit -nm x'
block_bash 'git commit -anm x'
block_bash 'git push --no-verify origin feat/x'
block_bash 'git merge --no-verify feat/x'
block_bash 'LEFTHOOK=0 git commit -m x'
block_bash 'LEFTHOOK=false git push origin feat/x'
block_bash 'export LEFTHOOK=0'
block_bash 'git config core.hooksPath /tmp/h'
block_bash 'git -c core.hooksPath=/dev/null commit -m x'
block_bash 'git -c core.fsmonitor=./x status'
block_bash 'git update-index --fsmonitor'
block_bash 'git config user.name x'
block_bash 'git config --global user.email a@b.c'
block_bash 'git config --unset user.name'
block_bash 'git config --add x.y z'
block_bash 'git config -e'
block_bash 'git config set user.name x'
block_bash 'git -C /repo config alias.x "!rm"'
allow_bash 'git config --get user.name'
allow_bash 'git config --global --get user.email'
allow_bash 'git config --list'
allow_bash 'git config -l --show-origin'
allow_bash 'git config user.name'
allow_bash 'git config get user.name'
allow_bash 'git commit -m "skip -n and --no-verify in docs"'
allow_bash 'git commit -am "fix"'

# --- guard-bash.sh: .git internals ---------------------------------------------
block_bash 'cat .git/config'
block_bash 'ls .git/hooks'
block_bash 'echo x > .git/hooks/pre-commit'
block_bash 'echo x >> .git/info/exclude'
block_bash 'cat .git/worktrees/LAB-1/gitdir'
block_bash 'cat .git/worktrees/LAB-1/commondir'
block_bash 'sed -i s/x/y/ .git/worktrees/LAB-1/config.worktree'
block_bash 'cat .GIT/HOOKS/pre-push'
allow_bash 'cat .gitignore'
allow_bash 'ls .github/workflows'

# --- guard-bash.sh: secret env files -------------------------------------------
block_bash 'cat .env.local'
block_bash 'cat .env'
block_bash 'cp .env x'
block_bash 'cat ./config/.env.production'
block_bash 'docker run --env-file=.env img'
block_bash 'node --env-file .env.local x.js'
block_bash 'source .env'
block_bash 'cat .ENV'
block_bash 'cat .en?.local'
block_bash 'cat .env*'
block_bash 'cat .env{,.local}'
block_bash 'grep -r SECRET .env.development'
block_bash 'cat "$HOME/app/.env.test"'
allow_bash 'cat .env.example'
allow_bash 'cp .env.example .env.sample'
block_bash 'cat .env.sample.bak'
block_bash 'cat a,.env'
allow_bash 'echo "$NODE_ENV"'
allow_bash 'pnpm test'

# --- heredoc commit message that merely mentions dangerous text ---------------
allow_bash $'git commit -m "$(cat <<\'EOF\'\nchore: guard against rm -rf, git push --force and .git/hooks\n\nAlso cat .env.local is blocked.\nEOF\n)"'

# --- scope change (approved): extra blocks -------------------------------------
block_bash 'git -c core.fsmonitor=./x status'
block_bash 'git -c core.fsmonitor=true commit -m x'
block_bash 'HUSKY=0 git commit -m x'
block_bash 'HUSKY=false git push origin feat/x'
block_bash 'git push --mirror origin'
block_bash 'git branch -f main HEAD~3'
block_bash 'git branch --force main HEAD~3'
block_bash 'git branch -M old new'
block_bash 'echo "gitdir: /tmp/evil" > .git'
block_bash 'printf x > worktree/.git'
allow_bash 'git branch -m old new'
allow_bash 'git push origin feat/x 2>&1 | tail -1'

# --- scope change (approved): .env.sample.bak is secret -------------------------
block_bash 'cat .env.sample.bak'
block_read .env.sample.bak
allow_bash 'cp .env.example .env.sample'

# --- scope change (approved): heredoc hang regression ---------------------------
# Used to loop forever: the inner check overwrote BASH_REMATCH of the outer one.
allow_bash $'git commit -m "$(cat <<\'EOF\'\nfix: x\nEOF\n)"'
allow_bash $'git commit -m "$(cat <<EOF\nfirst $(echo nested) line\nEOF\n)"'
block_bash $'git commit -m "$(cat <<\'EOF\'\nmsg\nEOF\n)" && rm -rf x'
block_bash $'sh <<EOF\ngit push --force\nEOF'

# --- scope change (approved): Bash writes to protected config -------------------
# Writes from Bash skip the Edit ask rule, so the guard blocks them.
# Redirects
block_bash "printf '\\n' >> .claude/settings.json"
block_bash 'echo x > .claude/settings.json'
block_bash 'echo x>.claude/settings.json'
block_bash 'echo x &> .mcp.json'
block_bash 'echo x &>> .mcp.json'
block_bash 'echo x 2> lefthook.yml'
block_bash 'echo x 2>>.github/workflows/ci.yml'
block_bash 'echo x >| .claude/settings.local.json'
block_bash 'echo x > lefthook-local.yml'
block_bash 'ls; echo x >> .github/CODEOWNERS'
block_bash $'cat > .claude/hooks/guard-bash.sh <<\'EOF\'\nexit 0\nEOF'
block_bash 'echo x > "$CLAUDE_PROJECT_DIR/.claude/settings.json"'
block_bash 'echo x > "$CLAUDE_PROJECT_DIR"/.claude/hooks/guard-files.sh'
block_bash 'echo x > ./.claude//settings.json'
block_bash 'echo x > .claude/x/../settings.json'
block_bash 'echo x > .CLAUDE/Settings.JSON'
block_bash 'echo {} > .claude/sett*'
block_bash 'echo x 1<> .mcp.json'
block_bash 'jq . .claude/settings.json > /tmp/s && echo y > .claude/settings.json'
block_bash 'bash -c "echo x >> .claude/settings.json"'
block_bash 'echo $(echo x > .mcp.json)'
# tee
block_bash 'echo x | tee .claude/settings.json'
block_bash 'echo x | tee -a .claude/hooks/guard-bash.sh'
block_bash 'echo x | sudo tee .mcp.json >/dev/null'
# cp / mv / install / ln
block_bash 'cp /tmp/s.json .claude/settings.json'
block_bash 'cp -f /tmp/settings.json .claude/'
block_bash 'cp -t .github/workflows /tmp/ci.yml'
block_bash 'cp -r /tmp/evil/.claude .'
block_bash 'cp /tmp/x/* .claude/'
block_bash 'find . -name x -exec cp {} .claude/settings.json \;'
block_bash 'mv /tmp/s.json .claude/settings.json'
block_bash 'mv .claude/settings.json /tmp/s.json'
block_bash 'mv .claude .claude-old'
block_bash 'install -m 755 /tmp/g.sh .claude/hooks/guard-bash.sh'
block_bash 'install -d .github/workflows'
block_bash 'ln -sf /tmp/evil.json .claude/settings.json'
block_bash 'ln -s "$PWD/.claude/settings.json" /tmp/link'
# dd / sed -i / perl -i / truncate
block_bash 'dd if=/tmp/x of=.claude/settings.json'
block_bash 'sed -i s/a/b/ .claude/settings.json'
block_bash "sed -i.bak 's/a/b/' lefthook.yml"
block_bash 'sed --in-place -e s/a/b/ .mcp.json'
block_bash 'sed --in-place=.bak s/a/b/ .mcp.json'
block_bash "sed -i '' s/a/b/ .claude/hooks/guard-bash.sh"
block_bash 'sed -Ei s/a/b/ .github/workflows/ci.yml'
block_bash 'perl -pi -e s/a/b/ .claude/settings.json'
block_bash 'perl -i.bak -pe s/a/b/ lefthook-local.yml'
block_bash 'truncate -s 0 .claude/settings.json'
# chmod / chown
block_bash 'chmod -x .claude/hooks/guard-bash.sh'
block_bash 'chmod 000 .claude/settings.json'
block_bash 'chmod -R 777 .claude'
block_bash 'chown root:root .mcp.json'
block_bash 'chgrp staff .github'
# Reads and writes elsewhere stay allowed
allow_bash 'cat .claude/settings.json'
allow_bash 'jq . .claude/settings.json'
allow_bash "jq '.hooks' .claude/settings.json > /tmp/hooks.json"
allow_bash 'grep -n deny .claude/settings.json'
allow_bash 'head .claude/hooks/guard-bash.sh 2>&1 | tail -3'
allow_bash 'bash .claude/hooks/test-guards.sh'
allow_bash 'ls -la .claude/hooks .github'
allow_bash 'cp .claude/settings.json /tmp/settings.backup.json'
allow_bash 'diff .mcp.json /tmp/mcp.json'
allow_bash 'sed -n 1,20p lefthook.yml'
allow_bash 'sed s/a/b/ .claude/settings.json > /tmp/out.json'
allow_bash 'perl -ne print .claude/settings.json'
allow_bash 'tee /tmp/log.txt < .claude/settings.json'
allow_bash 'echo "do not run: echo x >> .claude/settings.json"'
allow_bash 'git commit -m "guard >> .claude/settings.json"'
allow_bash 'echo x > .claude/notes.md'
allow_bash 'echo x > settings.json'
allow_bash 'echo x > .github-notes.txt'
allow_bash 'mv .claude/notes.md .claude/notes-old.md'
allow_bash 'chmod +x scripts/run.sh'
allow_bash 'cp -r src /tmp/src-copy'
allow_bash 'cp -r .claude /tmp/claude-backup'
allow_bash 'pnpm test 2>&1 | tail -5'

# --- jq missing --------------------------------------------------------------
nojq=$(mktemp -d)
for g in guard-bash.sh guard-files.sh; do
  printf '{}' | PATH="$nojq" "$BASH" "$DIR/$g" >/dev/null 2>&1
  report 2 $? "$g without jq"
done
rmdir "$nojq"

# --- executable bits ---------------------------------------------------------
for f in env-names.sh guard-bash.sh guard-files.sh test-guards.sh; do
  [[ -x $DIR/$f ]]
  report 0 $? "$f is executable"
done

# --- summary -----------------------------------------------------------------
for line in "${failed[@]}"; do echo "FAIL  $line"; done
echo "----"
echo "guards: $pass passed, $fail failed, $((pass + fail)) total"
((fail == 0))
