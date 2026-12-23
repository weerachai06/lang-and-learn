#!/bin/bash
# PostToolUse: after a TS edit, run typecheck, tests and ast-grep. Exit 2 sends the errors to Claude.

file=$(jq -r '.tool_input.file_path // empty')
case "$file" in
  "$CLAUDE_PROJECT_DIR"/apps/*.ts | "$CLAUDE_PROJECT_DIR"/apps/*.tsx) ;;
  "$CLAUDE_PROJECT_DIR"/packages/*.ts | "$CLAUDE_PROJECT_DIR"/packages/*.tsx) ;;
  *) exit 0 ;;
esac

cd "$CLAUDE_PROJECT_DIR" || exit 0
output=$(bun run check 2>&1) && exit 0
tail -n 40 <<<"$output" >&2
exit 2
