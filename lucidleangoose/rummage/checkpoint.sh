#!/bin/sh
# Save a practice run in git: checkpoint.sh <run prefix> <name> "<one line about it>". It overwrites the same names each time and pushes the present branch to wip/rummage-balance.
set -e; cd "$(dirname "$0")"; C=../docs/people-body/rummage/checkpoints
for x in pi vf log best; do if [ -f "$1.$x" ]; then cp "$1.$x" "$C/$2.$x"; fi; done
L="| \`$2.pi\`, \`$2.vf\`, \`$2.log\`, \`$2.best\` | $3 Last line of the log: $(tail -1 "$1.log" | tr '|' ';') |"
grep -v "^| \`$2.pi\`" "$C/README.md" | awk -v l="$L" '{print} /^\| `flat-60min/ {print l}' > /tmp/ck.$$ && cp /tmp/ck.$$ "$C/README.md"
git add "$C" && git commit -qm "Rummage 3D: checkpoint $2

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01YA9gERFoAybP5FxbEfPy6B" -- "$C" && git push -q origin HEAD:wip/rummage-balance && git log --oneline -1
