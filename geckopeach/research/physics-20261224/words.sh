#!/bin/sh
# Word errors with each switch, Whisper small.en only (../natural-20261222/join/words.py uses two judges).   sh words.sh <texts.json> <folder of today> <folder> ...
cd "$(dirname "$0")/../natural-20261222/join" || exit 1
exec nice -n 12 python3 - "$@" <<'P'
import sys, json, numpy as np
sys.argv, a = ['words.py'], sys.argv[1:]
sys.path.insert(0, '.')
import words
T = json.load(open(a[0])); J = words.judges.get('whisper-small.en', threads=1); base = None
for d in a[1:]:
    h = {i: J.transcribe(words.load(f'{d}/{i}.wav')) for i in T}; e = {i: words.score(T[i], h[i]) for i in T}
    print(d.rstrip('/').split('/')[-1], 'wrong', sum(x[0] for x in e.values()), 'of', sum(x[1] for x in e.values()), ' | '.join(h[i] for i in T if e[i][0]), flush=True)
P
