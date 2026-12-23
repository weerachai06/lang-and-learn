#!/bin/bash
# PreToolUse guardrail. Exit 2 blocks the tool call.
# It matches text, so it stops mistakes, not deliberate evasion.

block() {
  echo "BLOCKED by .claude/hooks/guardrail.sh: $1. The user does not allow this." >&2
  exit 2
}

input=$(cat)
command=$(jq -r '.tool_input.command // empty' <<<"$input") || block "cannot parse hook input"
paths=$(jq -r '.tool_input | .file_path, .path, .glob | select(. != null)' <<<"$input")

# .env, .env.*, .dev.vars*; *.example files hold no secrets and stay allowed
env_file='(^|[[:space:]/"'\''=<>(:@{,*])(\.env|\.dev\.vars)(\.[[:alnum:]_*-]+)*($|[[:space:]"'\'');|&<>:},*])'
has_env_file() {
  sed -E 's/(\.env|\.dev\.vars)(\.[[:alnum:]_-]+)*\.example//g' <<<"$1" | grep -qE "$env_file"
}

has_env_file "$paths" && block "env file access"
[ -z "$command" ] && exit 0
has_env_file "$command" && block "env file access"

start='(^|[;&|(`[:space:]/])'
grep -qE "${start}sudo([[:space:]]|\$)" <<<"$command" && block "sudo"

# rm with both recursive and force, in any flag order, per command segment
while IFS= read -r segment; do
  grep -qE "${start}rm[[:space:]]" <<<"$segment" || continue
  grep -qE '[[:space:]](-[[:alnum:]]*[rR]|--recursive)' <<<"$segment" &&
    grep -qE '[[:space:]](-[[:alnum:]]*f|--force)' <<<"$segment" &&
    block "rm -rf"
done < <(tr ';&|' '\n' <<<"$command")

git_patterns=(
  'push[^;&|]*[[:space:]](--force|-[[:alnum:]]*f|\+)'
  'reset[^;&|]*--hard'
  'clean[^;&|]*[[:space:]](-[[:alnum:]]*f|--force)'
  'branch[^;&|]*[[:space:]]-D'
  '(checkout|restore)([[:space:]]+[^;&|]*)?[[:space:]]\.($|[[:space:];&|])'
)
for pattern in "${git_patterns[@]}"; do
  grep -qE "${start}git[[:space:]]([^;&|]*[[:space:]])?${pattern}" <<<"$command" &&
    block "destructive git command"
done

exit 0
