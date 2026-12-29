# The 79 texts by man 3 at the values of the page, with each form of the folds.   bash texts.sh <out folder>
set -e; cd "$(dirname "$0")"; O=$1; R=../../..; T=$R/research/training-20261228/scripts/texts.json; P="rate=1.3 pitch=0.8 quiet=1"; B="breath=1.6 air=0.1 high=4"; N="$R/data/net-man3.bin"; LIST=$(python3 -c "import json;print(','.join(json.load(open('$T'))))"); S=w1,w5,w9,w13,w17,w21,w25,w29,w33,w37
r() { n=$1; shift; nice node folds.mjs text $N - $T "$LIST" $O/$n $P "$@"; }
r today form=today; r C hf=1.4 lead=0.45; r CB hf=1.4 lead=0.45 $B; r CBW hf=1.4 lead=0.45 $B wander=1
nice node folds.mjs text $N - $T $S $O/m1 $P hf=1.4 lead=0.45 dump=1; nice node folds.mjs text $N - $T $S $O/m2 $P form=lf dump=1; python3 match.py $O/m1 $O/m2 $O/match.json
r L form=lf lead=0.4 $B wander=0.5 match=$O/match.json
r N form=today natural=0.8; r F natural=0.8 hf=2 lead=0.65 $B; r NCB natural=0.8 hf=1.4 lead=0.45 $B
