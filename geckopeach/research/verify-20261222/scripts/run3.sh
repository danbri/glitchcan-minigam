#!/bin/bash
while pgrep -f gcseed.py >/dev/null; do sleep 5; done
cd /tmp/claude-0/s/771556418488/scratchpad/adv/m/geckopeach; export LOSS_WORK=/tmp/claude-0/s/771556418488/scratchpad/adv/lw
nice -n 10 python3 research/geometry-20261221/loss/adv.py run 5 6 0 7 gc x 2>/dev/null
python3 - <<'P'
s=open('research/geometry-20261221/loss/adv.py').read().replace("'rows-%d.jsonl'%k","'asr-%d.jsonl'%k")
open('research/geometry-20261221/loss/adva.py','w').write(s)
P
nice -n 10 python3 research/geometry-20261221/loss/adva.py run 0 1 40 7,8 gc,gc168,live,live168 'moonshine-base|clean|hyp,moonshine-base|tel|hyp,parakeet-tdt|clean|hyp,parakeet-tdt|tel|hyp' && echo ALLDONE
