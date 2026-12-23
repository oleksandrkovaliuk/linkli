#!/bin/sh
# Checks a commit or pull request title against CONTRIBUTING.md. Used by the commit-msg hook and CI.
case "$1" in
  'Merge '* | 'Revert "'* | 'fixup! '* | 'squash! '*) exit 0 ;;
esac
if printf '%s' "$1" | LC_ALL=C grep -qE '^(feat|fix|refactor|perf|test|docs|style|chore|revert)\([a-z0-9-]+\): [^A-Z ].*[^. ]$'; then
  exit 0
fi
echo "Title must read 'type(area): imperative summary', in lower case, without a full stop." >&2
echo "Example: fix(updates): keep the first posts of a new site together" >&2
echo "Got: $1" >&2
exit 1
