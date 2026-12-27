#!/bin/bash
# fetch.sh <group> <work>: read the archive of the year as a stream and keep only the chosen files (no archive on the disk)   -> <work>/wav/<group>/<system>__<sentence>.wav
set -e; H=$(cd "$(dirname "$0")" && pwd); g=$1; W=$2; mkdir -p $W/wav/$g; [ $(df --output=avail -BG $W | tail -1 | tr -dc 0-9) -ge 5 ] || { echo disk; exit 1; }
if [[ $g == ttsds* ]]; then python3 -I - $H/lists/$g.json <<'P' | while read -r a b; do curl -sfL --retry 3 "https://huggingface.co/datasets/ttsds/listening_test/resolve/main/$a" -o "$W/wav/$g/$b" || echo "missing $a"; done
import json, sys, re
for a, s, i, *_ in json.load(open(sys.argv[1]))['files']: assert re.fullmatch(r'[\w./-]+', a) and '..' not in a; print(a, s + '__' + i + '_' + a.split('/')[-1])
P
else curl -sL --retry 3 https://huggingface.co/datasets/hewliyang/nisqa-blizzard-challenge-mos/resolve/main/Blizzard_${g:0:4}.tar.gz | python3 -I -c '
import tarfile, sys, json
g, out = sys.argv[1:3]; L = {f[0]: f[1] + "__" + f[2] + ".wav" for f in json.load(open(sys.argv[3]))["files"]}; n = 0
with tarfile.open(fileobj=sys.stdin.buffer, mode="r|gz") as t:
    for m in t:
        k = m.name.lstrip("./"); k = k if k in L else next((q for q in L if q.split("/", 1)[1] == k.split("/")[-1]), None)
        if m.isfile() and k and m.size < 5e7: open(out + "/" + L[k], "wb").write(t.extractfile(m).read()); n += 1
print(g, "kept", n, "of", len(L))' $g $W/wav/$g $H/lists/$g.json; fi
ls $W/wav/$g | wc -l; du -sh $W/wav/$g
