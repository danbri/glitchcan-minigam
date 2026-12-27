#!/bin/bash
# Falls and steps with the music of the app, in four processes: songs.sh <policy.pi> <first song> [songs, 60]. One line for each fall, then a table line. Uses watch.mjs and docs/studies/dance/dance.wasm.
P=$(realpath "$1"); from=$2; n=${3:-60}; cd "$(dirname "$0")"; t=$(mktemp -d); k=$((n / 4))
for w in 0 1 2 3; do FROM=$((from + w * k)) POLICY=$P node watch.mjs $k 60 > $t/$w & done; wait
cat $t/[0-3] | grep "^song" | python3 -c '
import re,sys
R=[l for l in sys.stdin]; f=lambda l,p:(lambda m: float(m.group(1)) if m else None)(re.search(p,l)); bad=lambda l:"FELL at" in l
fast=[l for l in R if f(l,r", (\d+) bpm")>150 or "style 6" in l]; ok=[l for l in R if not bad(l)]
for l in R:
    if "FELL" in l: print("  "+l.split(" | speed")[0][:150]+(" | after the stop" if re.search(r"[\d.]+ FELL",l) else "")+(" | after the push" if "push: FELL" in l else ""))
for l in ok:
    if f(l,r"greatest ([\d.]+)")>10: print("  "+l.split(" | speed")[0][:330])
B=[f(l,r"greatest ([\d.]+)") for l in ok]
print("back lean, %d dances without a fall: %d over 8 deg, %d over 10 deg, longest time over 10 deg %.2f s, greatest %.1f deg" % (len(ok),sum(b>8 for b in B),sum(b>10 for b in B),max(f(l,r"longest ([\d.]+)") for l in ok),max(B)))
name=sys.argv[1]
print("%s | songs %d | falls %d (fast songs %d of %d) | after the stop %d, after the push %d | steps in 10 s %.1f | worst side bend over 4 s %.1f, over 15 deg %.1f %% | knees %.0f | speed after the stop %.1f cm/s" % (name,len(R),sum(map(bad,R)),sum(map(bad,fast)),len(fast),sum(bool(re.search(r"[\d.]+ FELL",l)) for l in R),sum("push: FELL" in l for l in R),sum(f(l,r"right ([\d.]+)")+f(l,r"left ([\d.]+)") for l in ok)/len(ok),max(f(l,r"over 4 s ([\d.]+)") for l in ok),sum(f(l,r"over 15 deg ([\d.]+)") for l in ok)/len(ok),sum(f(l,r"knees ([\d.]+)") for l in ok)/len(ok),sum(f(l,r"stop ([\d.]+)") or 0 for l in ok)/len(ok)))' "$(basename $P .pi)"
