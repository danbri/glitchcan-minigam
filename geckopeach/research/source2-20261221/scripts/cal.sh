# Quick calibration: render the first NS (default 16) screen sentences for one voice with knobs, print source measures.
#   bash cal.sh <workdir> <tag> <voice> '<knobs json>'
D=$(cd "$(dirname "$0")" && pwd); W=$1; T=$2; V=$3; K=$4
lo=60; hi=300; [ "$V" != man ] && lo=100 && hi=500
NS=${NS:-16} WORKERS=2 python3 -I $D/srender.py $W/cal-$T $K $V 50 >/dev/null && python3 -I $D/srcmeasure.py $T $lo $hi $W/cal-$T/$V-*.flac
