#!/bin/sh
# Material, step 1: engine versions and renders.   setup.sh <repo> <work dir> <dir with ARCTIC parquet files>
set -e
R=$1; W=$2; H=$(cd "$(dirname "$0")" && pwd); mkdir -p "$W/eng" "$W/raw"
v(){ mkdir -p "$W/eng/$1"; (cd "$R"; git archive "$2" geckopeach/src geckopeach/data geckopeach/tools | tar x -C "$W/eng/$1"); }
v first b3782b98d; v d16 06a850158; v d21 531835abd^; v joint c0f335f92; v now 88346a67e; v lr 65715c86e
S="$H/../sentences.json"; r(){ nice -n 10 node "$H/render.mjs" "$W/eng/$1" "$2" "$S" "$W/raw/$3" $4 $5; }
r first man man-first; r d16 man man-d16; r d21 man man-d21; r joint man man-before; r now man man-now
r first woman woman-first; r d21 woman woman-d21; r now woman woman-now
L=$W/lr.json; (cd "$R"; git show 65715c86e:geckopeach/research/lessrobotic-20261222/settings.json) > "$L"
for n in A2 B C D E; do r lr man lr-$n "$L" $n; done
