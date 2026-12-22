#!/bin/bash
# run.sh <50|fresh|arctic|150> <name> <knobs.json> <voices> [judges]: render a sentence set with knobs for the voices
# (W render workers, nice), 16 kHz FLAC, UTMOS22 (prosody2 mos2.py), then each judge in turn on clean + tel (prosody2
# judge2.py). Sets: fresh = research/freshset-20261221/sentences.json (Harvard lists 21-35), arctic = arctic.json there
# (100 CMU ARCTIC prompts), 150 = research/largeset-20261216/sentences.json. RR = the repository whose engine renders
# (default: this one; a detached worktree of an older commit for the base). Out: $S/<set>/<name>.
# aa = research/avoiced-20261221/arctic-a.json (123 CMU ARCTIC prompts with a medial "a", not in the confirm sets: the
# screen set of this record). 50 = harness/sentences.py TRAIN + HELDOUT + HELDOUT2 (the screen set). Copy of research/freshset-20261221/scripts/run.sh.
# Copy of research/dh2-20261221/scripts. Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
R=${REPO:-$(cd "$(dirname "$0")/../../../.." && pwd)}; RR=${RR:-$R}
S=${S:-/tmp/claude-0/s/771556418488/scratchpad/wk/runs}
set=$1; n=$2; kf=$3; vs=$4; js=${5:-none}
o=$S/$set/$n; mkdir -p $o; cp $kf $o/knobs.json
python3 - $R $o $kf $vs $set $RR <<'PY'
import sys, os, json, subprocess
R, out, kf, voices, st, RR = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(','), sys.argv[5], sys.argv[6]
if st == '50':
    sys.path.insert(0, os.path.join(R, 'geckopeach')); from harness.sentences import TRAIN, HELDOUT, HELDOUT2; S = TRAIN + HELDOUT + HELDOUT2
else:
    f = {'aa': 'avoiced-20261221/arctic-a.json', 'fresh': 'freshset-20261221/sentences.json', 'arctic': 'freshset-20261221/arctic.json', '150': 'largeset-20261216/sentences.json'}[st]
    S = [s['text'] if isinstance(s, dict) else s for s in json.load(open(os.path.join(R, 'geckopeach/research', f)))]
kn = json.load(open(kf))
# ONLY=<regex>: render only the sentences that match (lower case); the other clips are symlinked from <set>/MR (the
# master render), for knobs that can change only those sentences (andDrop, andRel: "and a").
import re
only = os.environ.get('ONLY')
if only:
    for v in voices:
        for i, s in enumerate(S):
            t = os.path.join(out, f'{v}-{i:02d}.flac')
            if not re.search(only, s.lower()) and not os.path.exists(t): os.symlink(os.path.realpath(os.path.join(os.path.dirname(out), 'MR', f'{v}-{i:02d}.flac')), t)
items = [{'text': s, 'voice': v, 'out': os.path.join(out, f'{v}-{i:02d}.wav')} for v in voices for i, s in enumerate(S)
         if not os.path.exists(os.path.join(out, f'{v}-{i:02d}.flac'))]
procs = []
W = int(os.environ.get('W', '2'))
for w in range(W):
    p = subprocess.Popen(['nice', '-n', '10', 'node', os.path.join(RR, 'geckopeach/tools/render-batch.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    p.stdin.write(json.dumps({'knobs': kn, 'items': items[w::W]}) + '\n'); p.stdin.close(); procs.append(p)
for p in procs: print(p.stdout.read().strip()[:120]); p.wait()
json.dump({'sentences': S, 'voices': voices, 'engine': RR}, open(os.path.join(out, 'manifest.json'), 'w'))
subprocess.run(['python3', '-I', os.path.join(R, 'geckopeach/research/prosody2-20261216/scripts/tof.py'), out])
PY
[ -f $o/dnsmos.json ] || echo '{}' > $o/dnsmos.json
nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/mos2.py $R $o
[ "$js" = none ] || for j in ${js//,/ }; do [ -f $o/hyp-$j.json ] || nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/judge2.py $R $o $j; done
echo "$(date +%H:%M) done $set $n $vs"
