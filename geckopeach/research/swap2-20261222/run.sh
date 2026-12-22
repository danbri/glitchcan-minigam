#!/bin/bash
# one process at a time; each step resumes
W=/tmp/claude-0/s/771556418488/scratchpad/swap2; X=/home/user/wt-swap2/geckopeach/research/swap2-20261222; P="nice -n 10 python3 -I $X/scripts/swap2.py"; O=$X/rows
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
SUB="--ids $X/subset.json"
MW=ERR,RRR,fix:edge15,fix:mid30,fix:shp,fix:mov,fix:vow,fix:stop,fix:lrwy
H=ERR,RRR,EEE,fix:b0-2.5k,fix:edge15,fix:edge30,fix:mid30,fix:vow,fix:stop,fix:lrwy,fix:nas,fix:fric,fix:dtw,fix:shp,fix:mov
HO=ERR:old,EEE:old,fix:edge15:old,fix:edge30:old,fix:mid30:old,fix:vow:old,fix:stop:old,fix:lrwy:old,fix:dtw:old,fix:shp:old,fix:mov:old
[ -f $X/tracks-bdl.json ] || nice -n 10 python3 -I $X/scripts/tracks.py $W bdl $X/tracks-bdl.json
for t in A O; do $P judge $W bdl $t parakeet-tdt $O/parakeet-tdt.jsonl; done
$P make $W aew S $SUB; $P make $W bdl B $SUB
for j in moonshine-base parakeet-tdt; do $P judge $W aew S $j $O/$j.jsonl $SUB; done
for j in moonshine-base parakeet-tdt; do $P judge $W bdl B $j $O/$j.jsonl $SUB; done
$P judge $W bdl A ctc $O/ctc.jsonl --conds $H
$P judge $W bdl O ctc $O/ctc.jsonl --conds $HO
$P judge $W bdl A utmos22 $O/utmos22.jsonl
$P judge $W bdl O utmos22 $O/utmos22.jsonl --conds raw:B:old,ERR:old,EEE:old,fix:edge15:old,fix:mid30:old,fix:vow:old,fix:shp:old,fix:mov:old
$P judge $W bdl A whisper-small.en $O/whisper.jsonl --conds $MW
$P judge $W bdl O whisper-small.en $O/whisper.jsonl --conds ERR:old,fix:shp:old,fix:mov:old
$P judge $W bdl B utmos22 $O/utmos22.jsonl $SUB
echo ALLDONE
