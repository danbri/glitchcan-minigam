R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a9200055a6341103a
for d in "$@"; do [ -f $d/dnsmos.json ] || echo '{}' > $d/dnsmos.json; [ -f $d/mos.json ] || nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/mos2.py $R $d; echo "$(date +%H:%M) mos $d"; done
