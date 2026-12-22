#!/bin/bash
# autosave.sh: every 25 min copy the caches (gzip) and map lines into the research folder, commit, push to wip/geckopeach-loss.
W=${LOSS_WORK:-/tmp/claude-0/s/771556418488/scratchpad/loss}; D=/home/user/wt-loss/geckopeach/research/loss-20261221
while [ ! -f $W/stop-autosave ]; do
  sleep ${1:-1500}
  cp $W/knobtable.json $D/ 2>/dev/null
  cp $W/steps.json $W/live.json $D/ 2>/dev/null; cat $W/pairs-*.jsonl 2>/dev/null | gzip -9 > $D/pairs.jsonl.gz; cat $W/cache-*.jsonl | gzip -9 > $D/cache.jsonl.gz
  cd /home/user/wt-loss && git add -A && git commit -qm "geckopeach loss WIP: autosave of the loss cache and knob map

Co-Authored-By: Claude Code <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01YA9gERBTES9GzL9XvFwvLZ" && git push -q origin HEAD:wip/geckopeach-loss
done
