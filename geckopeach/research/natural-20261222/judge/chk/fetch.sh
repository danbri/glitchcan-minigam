#!/bin/bash
# fetch.sh <year> <work>: read the archive as a stream, keep only the files of lists/<year>*.json -> <work>/wav/<group>/<system>__<sentence>.wav
H=$(cd "$(dirname "$0")" && pwd); y=$1; W=$2; [ $(df --output=avail -BG $W | tail -1 | tr -dc 0-9) -ge 5 ] || { echo disk; exit 1; }
curl -sL --retry 3 https://huggingface.co/datasets/hewliyang/nisqa-blizzard-challenge-mos/resolve/main/Blizzard_$y.tar.gz | nice -n 15 python3 -I -c '
import tarfile, sys, json, glob, os
y, W, H = sys.argv[1:]; L = {}
for l in glob.glob(f"{H}/lists/{y}*.json"):
    g = os.path.basename(l)[:-5]; os.makedirs(f"{W}/wav/{g}", exist_ok=True)
    for f in json.load(open(l))["files"]: L[f[0].split("/")[-1]] = f"{W}/wav/{g}/{f[1]}__{f[2]}.wav"
n = 0
with tarfile.open(fileobj=sys.stdin.buffer, mode="r|gz") as t:
    for m in t:
        k = m.name.split("/")[-1]
        if m.isfile() and k in L and m.size < 5e7: open(L[k], "wb").write(t.extractfile(m).read()); n += 1
print(y, "kept", n, "of", len(L))' $y $W $H
