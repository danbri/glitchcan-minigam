#!/bin/bash
# save.sh: compact copy of the scratch rows into runs/rows.jsonl.gz, then commit and push the WIP branch.
D=$(cd "$(dirname "$0")/.." && pwd); W=${R3_WORK:-/tmp/claude-0/s/771556418488/scratchpad/release3/w}; mkdir -p $D/runs
cat $W/rows-*.jsonl | gzip -9n > $D/runs/rows.jsonl.gz
cd $D && git add -A . && git commit -qm "geckopeach release3 WIP: ${1:-results}

Co-Authored-By: Claude Code <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01YA9gERBTES9GzL9XvFwvLZ" && git push -q origin HEAD:wip/geckopeach-release3 && git log --oneline -1
