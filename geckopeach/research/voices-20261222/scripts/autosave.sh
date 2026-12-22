#!/bin/bash
# autosave.sh <minutes>: copies the score cache and the design rows into the research folder, commits, pushes the WIP branch, until <work>/stop exists.
W=${LOSS_WORK:-/tmp/claude-0/s/771556418488/scratchpad/voices/w}; R=/home/user/wt-voices; D=$R/geckopeach/research/voices-20261222
save() {
  cat $W/cache-[!r]*.jsonl | grep -vE '"k": "a[0-9a-f]{20}[|"]' | gzip -9n > $D/cache.jsonl.gz; ls $W/pairs-*.jsonl >/dev/null 2>&1 && cat $W/pairs-*.jsonl | gzip -9n > $D/pairs.jsonl.gz
  cd $R && git add geckopeach docs && git commit -qm "geckopeach voices WIP: autosave of the score cache" && git push -qf origin HEAD:refs/heads/wip/geckopeach-voices && echo saved $(date +%H:%M)
}
if [ "$1" = once ]; then save; exit; fi
while [ ! -f $W/stop ]; do sleep $((60 * ${1:-25})); save; done
