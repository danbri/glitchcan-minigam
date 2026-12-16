# jq.sh jobfile: lines "dir judge"; serial, nice 10 (prosody2 judge2.py)
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a9200055a6341103a
while read d j; do [ -z "$d" ] && continue; s=$(date +%s); nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/judge2.py $R $d $j; echo "$(date +%H:%M) $d $j $(( $(date +%s)-s ))s"; done < $1
