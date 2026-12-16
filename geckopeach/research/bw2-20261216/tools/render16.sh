#!/bin/bash
# render16.sh VAR OUT [VOICES] : 50 Harvard sentences (render.py) from variant VAR into OUT, then 16 kHz FLAC
set -e
B=/tmp/claude-0/s/771556418488/scratchpad/bw2; V=$B/var/$1; O=$B/r/$2
mkdir -p $O; [ -f $O/done ] && exit 0
VOICES=${3:-man,woman} python3 $V/geckopeach/tools/errors/render.py $V $O > $O.render.log 2>&1
python3 - $O <<'PY'
import sys, os, soundfile as sf
sys.path.insert(0, '/tmp/claude-0/s/771556418488/scratchpad/bw2/var/base/geckopeach')
from harness.render import load16k
d = sys.argv[1]
for f in sorted(os.listdir(d)):
    if f.endswith('.wav'):
        p = os.path.join(d, f); sf.write(p[:-4] + '.flac', load16k(p), 16000, subtype='PCM_16'); os.remove(p)
PY
touch $O/done
