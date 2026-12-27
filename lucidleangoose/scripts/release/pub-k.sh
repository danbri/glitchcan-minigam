# pub-k.sh: checks of the release build in ana-pub, then push. Run after rel2.sh.
S=/tmp/claude-0/s/088318727467/scratchpad; cd $S/ana-pub/lucidleangoose; date -u +%T
timeout 1500 node scripts/ana-pick-check.mjs app --apples 12 > $S/livefoot/pick-k.out 2>&1; grep -E '^passed|^all passed|apples|fall' $S/livefoot/pick-k.out | tail -4 | cut -c1-240; grep -q '^passed' $S/livefoot/pick-k.out || { echo "NOT PUSHED: pick"; tail -8 $S/livefoot/pick-k.out | cut -c1-300; exit 1; }
timeout 900 node scripts/ana-feet-check.mjs app > $S/livefoot/feet-k.out 2>&1; grep -q '^Good' $S/livefoot/feet-k.out || { echo "NOT PUSHED: feet"; grep -v agent-proxy $S/livefoot/feet-k.out | tail -8 | cut -c1-300; exit 1; }
timeout 600 node scripts/ana-dance-check.mjs app --song 102 --style 0 > $S/livefoot/dance-k.out 2>&1; grep -qE '^passed' $S/livefoot/dance-k.out || { echo "NOT PUSHED: dance"; grep -v agent-proxy $S/livefoot/dance-k.out | tail -8 | cut -c1-300; exit 1; }
timeout 100 node $S/livefoot/worlds2.mjs app '#nodes' '#dragon' 2>&1 | grep '^{' | tee $S/livefoot/worlds-k.out | cut -c1-160; grep -q '"nodes":true' $S/livefoot/worlds-k.out || { echo "NOT PUSHED: node editor"; exit 1; }
date -u +%T; bash $S/livefoot/push-inside.sh
