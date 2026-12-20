#!/bin/bash
# scr.sh <name> <knobs.json> [voices]: render the 150 large-set Harvard sentences (prosody2 lrender.py logic, 2 render
# workers under nice) for the voices (default man,woman,boy,girl) into $S/<name>, then UTMOS22 (prosody2 mos2.py).
# The machine is shared: at most 2 CPU-heavy processes per agent.
R=${REPO:-$(cd "$(dirname "$0")/../../../.." && pwd)}
S=${S:-/tmp/claude-0/s/771556418488/scratchpad/dur/runs}
n=$1; kf=$2; vs=${3:-man,woman,boy,girl}
mkdir -p $S/$n; cp $kf $S/$n/knobs.json
python3 - $R $S/$n $kf $vs <<'PY'
import sys, os, json, subprocess
R, out, kf, voices = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',')
S = json.load(open(os.path.join(R, 'geckopeach/research/largeset-20261216/sentences.json')))
S = [s['text'] if isinstance(s, dict) else s for s in S]
kn = json.load(open(kf))
items = [{'text': s, 'voice': v, 'out': os.path.join(out, f'{v}-{i:02d}.wav')} for v in voices for i, s in enumerate(S)
         if not os.path.exists(os.path.join(out, f'{v}-{i:02d}.flac'))]
procs = []
for w in range(2):
    p = subprocess.Popen(['nice', '-n', '10', 'node', os.path.join(R, 'geckopeach/tools/render-batch.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    p.stdin.write(json.dumps({'knobs': kn, 'items': items[w::2]}) + '\n'); p.stdin.close(); procs.append(p)
for p in procs: p.stdout.read(); p.wait()
json.dump({'sentences': S, 'voices': voices}, open(os.path.join(out, 'manifest.json'), 'w'))
subprocess.run(['python3', '-I', os.path.join(R, 'geckopeach/research/prosody2-20261216/scripts/tof.py'), out])
PY
[ -f $S/$n/dnsmos.json ] || echo '{}' > $S/$n/dnsmos.json
nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/mos2.py $R $S/$n
echo "$(date +%H:%M) done $n"
