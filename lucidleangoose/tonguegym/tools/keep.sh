#!/bin/sh
# Copies the networks and the log of a run into the repository and pushes them. tools/keep.sh <seed number>. Run from the crate folder.
set -e
D=../docs/people-body/tongue-gym/checkpoints
for x in pi vf; do cp "runs/s$1.$x" "$D/seed$1.$x"; done; cp "runs/s$1.log" "$D/seed$1.txt"
git add "$D"
git commit -qm "Tongue gym: networks of seed $1, $(tail -1 runs/s$1.log | cut -d'|' -f1)

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01YA9gERFoAybP5FxbEfPy6B" -- "$D"
git pull -q --rebase origin master
git push -q origin HEAD:master
git log --oneline -1
