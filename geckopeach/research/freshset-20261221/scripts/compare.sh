#!/bin/bash
# compare.sh: the four-judge rule (prosody3 cmp5.py) for every comparison of the fresh-set check, then summary.py.
# The direction is "without the change -> with it", so a negative WER change means the adoption helps:
#   total: B (1350af8e, before the first adoption of 2026-12-21) -> M (master 07f5adfa)
#   each adoption: <variant with that knob turned back> -> M
# Out: cmp/<set>-<name>.txt and .json, summary-<set>.md/.json. Record: docs/geckopeach-freshset-20261221.md.
R=${REPO:-$(cd "$(dirname "$0")/../../../.." && pwd)}; D=$(cd "$(dirname "$0")/.." && pwd)
S=${S:-/tmp/claude-0/s/771556418488/scratchpad/fresh/runs}; mkdir -p $D/cmp
C=$R/geckopeach/research/prosody3-20261216/scripts/cmp5.py
one() { # set name A B voices nsent
  [ -d $S/$1/$3 ] && [ -d $S/$1/$4 ] || return
  NSENT=$6 VOICES=$5 JSON=$D/cmp/$1-$2.json python3 -I $C $S/$1/$3 $S/$1/$4 > $D/cmp/$1-$2.txt
  echo "$2:$D/cmp/$1-$2.json:$3:$4"
}
for st in fresh arctic; do n=150; [ $st = arctic ] && n=100
  specs=$(one $st total B M man,woman,boy,girl $n; one $st funcIH F M man,woman,boy,girl $n; one $st accentPeakSyl P M man,woman,girl $n
          one $st onset O M man,woman,boy,girl $n; one $st G1 G M man,boy $n; one $st nuclear N M girl $n)
  [ -n "$specs" ] && python3 -I $D/scripts/summary.py $D/summary-$st.md $specs > /dev/null
done
true
