# wq.sh voice dir...: Whisper small.en on one voice of each dir (manifest voices set to that voice for the run, then restored)
R=/home/user/glitchcan-minigam/.claude/worktrees/agent-a9200055a6341103a
v=$1; shift
for d in "$@"; do
  cp $d/manifest.json $d/manifest.full.json
  python3 -c "import json,sys;m=json.load(open('$d/manifest.json'));m['voices']=['$v'];json.dump(m,open('$d/manifest.json','w'))"
  s=$(date +%s); nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/judge2.py $R $d whisper-small
  mv $d/manifest.full.json $d/manifest.json
  echo "$(date +%H:%M) $d whisper $v $(( $(date +%s)-s ))s"
done
