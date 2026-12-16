#!/bin/bash
# mkvar.sh NAME '{"hfVisc":0.004,...}' : copy of the worktree's geckopeach/{src,data,tools,harness} with ACOUSTIC values set, vowels retrained
set -e
R=${REPO:-/home/user/glitchcan-minigam/.claude/worktrees/agent-a09a964ca3cc99ca3}
B=/tmp/claude-0/s/771556418488/scratchpad/bw2
V=$B/var/$1; rm -rf $V; mkdir -p $V/geckopeach
cp -r $R/geckopeach/src $R/geckopeach/data $R/geckopeach/tools $R/geckopeach/harness $R/geckopeach/package.json $V/geckopeach/
python3 - $V/geckopeach/src/tract-core.js "$2" <<'PY'
import sys, json, re
p, kv = sys.argv[1], json.loads(sys.argv[2] or '{}')
s = open(p).read(); a = s.index('export const ACOUSTIC'); b = s.index('\n}\n', a)
blk = s[a:b]
for k, v in kv.items():
    blk, n = re.subn(r'(\n  %s: )[^,]+,' % k, r'\g<1>%s,' % v, blk)
    assert n == 1, k
open(p, 'w').write(s[:a] + blk + s[b:])
PY
cd $V
[ -n "$NOTRAIN" ] || nice -n 5 node geckopeach/tools/train-vowels.mjs > $V/train.log 2>&1
echo made $1
