#!/bin/bash
# one process at a time; each step resumes
W=/tmp/claude-0/s/771556418488/scratchpad/swap2; X=/home/user/wt-swap2/geckopeach/research/swap2-20261222; P="nice -n 10 python3 -I $X/scripts/swap2.py"; O=$X/rows
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
SUB="--ids $X/subset.json"
while pgrep -f render2.mjs >/dev/null; do sleep 5; done
mkdir -p $O
MW=ERR,RRR,fix:edge15,fix:mid30,fix:shp,fix:mov,fix:vow,fix:stop,fix:lrwy
$P make $W bdl A; $P make $W bdl O
for j in moonshine-base parakeet-tdt; do for t in A O; do $P judge $W bdl $t $j $O/$j.jsonl; done; done
$P make $W aew S $SUB
for j in moonshine-base parakeet-tdt; do $P judge $W aew S $j $O/$j.jsonl $SUB; done
for t in A O; do $P judge $W bdl $t utmos22 $O/utmos22.jsonl; done
for t in A O; do $P judge $W bdl $t ctc $O/ctc.jsonl; done
$P make $W bdl B $SUB
for j in moonshine-base parakeet-tdt; do $P judge $W bdl B $j $O/$j.jsonl $SUB; done
$P judge $W bdl A whisper-small.en $O/whisper.jsonl --conds $MW
$P judge $W bdl O whisper-small.en $O/whisper.jsonl --conds ERR:old,fix:shp:old,fix:mov:old
$P judge $W bdl B utmos22 $O/utmos22.jsonl $SUB
echo ALLDONE
