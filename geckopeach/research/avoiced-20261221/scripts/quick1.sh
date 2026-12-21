#!/bin/bash
# quick.sh <name> <knobs.json> <voices> [judges] [words]: render only the large-set sentences that contain one of the
# words (default "a"), 16 kHz FLAC, then judges (default parakeet-tdt) on clean + tel. A fast check that a candidate
# moves the intended confusion before the 150-sentence runs (it is NOT the adoption test). Out: $S/quick/<name>.
# Then: REPO=<repo> python3 -I awcount.py $S/quick/<name> --voices <voices>. Copy of research/dh-20261221/scripts/quick1.sh. Copy of research/dh2-20261221/scripts. Record: docs/geckopeach-avoiced-20261221.md.
R=${REPO:-$(cd "$(dirname "$0")/../../../.." && pwd)}
S=${S:-/tmp/claude-0/s/771556418488/scratchpad/av/runs}
n=$1; kf=$2; vs=$3; js=${4:-parakeet-tdt}; ws=${5:-a}
o=$S/quick/$n; mkdir -p $o; cp $kf $o/knobs.json
python3 - $R $o $kf $vs $ws <<'PY'
import sys, os, json, subprocess
R, out, kf, voices, ws = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(','), set(sys.argv[5].split(','))
sys.path.insert(0, os.path.join(R, 'geckopeach')); from harness.text import normalise
S = [s['text'] if isinstance(s, dict) else s for s in json.load(open(os.path.join(R, 'geckopeach/research/largeset-20261216/sentences.json')))]
S = [s for s in S if ws & set(normalise(s))]
kn = json.load(open(kf))
items = [{'text': s, 'voice': v, 'out': os.path.join(out, f'{v}-{i:02d}.wav')} for v in voices for i, s in enumerate(S)
         if not os.path.exists(os.path.join(out, f'{v}-{i:02d}.flac'))]
procs = []
for w in range(1):
    p = subprocess.Popen(['nice', '-n', '10', 'node', os.path.join(R, 'geckopeach/tools/render-batch.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    p.stdin.write(json.dumps({'knobs': kn, 'items': items[w::1]}) + '\n'); p.stdin.close(); procs.append(p)
for p in procs: p.stdout.read(); p.wait()
json.dump({'sentences': S, 'voices': voices}, open(os.path.join(out, 'manifest.json'), 'w'))
subprocess.run(['python3', '-I', os.path.join(R, 'geckopeach/research/prosody2-20261216/scripts/tof.py'), out])
print(len(S), 'sentences')
PY
for j in ${js//,/ }; do nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/judge2.py $R $o $j; done
echo "$(date +%H:%M) done quick $n $vs"
