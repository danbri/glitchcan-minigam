#!/bin/bash
# order after 15:05 UTC; one process at a time; each step resumes
W=/tmp/claude-0/s/771556418488/scratchpad/swap2; X=/home/user/wt-swap2/geckopeach/research/swap2-20261222; P="nice -n 10 python3 -I $X/scripts/swap2.py"; O=$X/rows
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
SUB="--ids $X/subset.json"
l() { python3 -I $X/scripts/swap2.py list | python3 -c "import ast,sys,re;t=ast.literal_eval(sys.stdin.read())['$1'][1];print(','.join(c for c in t if re.fullmatch(r'$2',c)))"; }
H=ERR,RRR,EEE,fix:b0-2.5k,fix:edge15,fix:edge30,fix:mid30,fix:vow,fix:stop,fix:lrwy,fix:nas,fix:fric,fix:dtw,fix:shp,fix:mov
HO=ERR:old,EEE:old,fix:edge15:old,fix:edge30:old,fix:mid30:old,fix:vow:old,fix:stop:old,fix:lrwy:old,fix:shp:old,fix:mov:old
for t in A O; do $P judge $W bdl $t parakeet-tdt $O/parakeet-tdt.jsonl; done
$P make $W aew S $SUB
$P judge $W aew S moonshine-base $O/moonshine-base.jsonl $SUB
$P judge $W aew S parakeet-tdt $O/parakeet-tdt.jsonl $SUB --conds $(l S 'raw.*|RRR|ERR|fix:[^@]*|fixD.*|fix:...@(vow|lrwy|stop)')
[ -d $W/bdl/B-lead10 ] || nice -n 10 node $X/scripts/variants.mjs /home/user/wt-swap2 $W/bdl fast15,fast20,fastq15,fastc15,hyper12,hyper08,lead10
$P make $W bdl V
for j in moonshine-base parakeet-tdt; do $P judge $W bdl V $j $O/$j.jsonl; done
$P make $W bdl B $SUB
$P judge $W bdl B moonshine-base $O/moonshine-base.jsonl $SUB
$P judge $W bdl B parakeet-tdt $O/parakeet-tdt.jsonl $SUB --conds $(l B 'RDR|RER|EcR|l...?:.|fix:.*|brk:[^@]*|hum:[^@]*|fixD:[^@]*')
[ -d $W/bdl/A-rate12fast15 ] || nice -n 10 node $X/scripts/variants.mjs /home/user/wt-swap2 $W/bdl fast15,fastc15,hyper12,rate12,rate12fast15 A
$P make $W bdl W
for j in moonshine-base parakeet-tdt; do $P judge $W bdl W $j $O/$j.jsonl; done
[ -d $W/bdl/B-relLF ] || { nice -n 10 node $X/scripts/variants.mjs /home/user/wt-swap2 $W/bdl relL,relF,relLF A; nice -n 10 node $X/scripts/variants.mjs /home/user/wt-swap2 $W/bdl relL,relF,relLF B; }
$P make $W bdl X
for j in moonshine-base parakeet-tdt; do $P judge $W bdl X $j $O/$j.jsonl; done
$P judge $W bdl A ctc $O/ctc.jsonl --conds $H
$P judge $W bdl O ctc $O/ctc.jsonl --conds ERR:old,EEE:old,fix:edge15:old,fix:mid30:old,fix:vow:old,fix:shp:old,fix:mov:old
$P judge $W bdl A whisper-small.en $O/whisper.jsonl --conds ERR,RRR,fix:edge15,fix:mid30,fix:shp,fix:mov,fix:vow,fix:lrwy
$P judge $W bdl A utmos22 $O/utmos22.jsonl --conds raw:rec,raw:B,raw:Ap,RRR,ERR,EEE,REE,fix:env,fix:b0-2.5k,fix:b2.5-8k,fix:edge15,fix:edge30,fix:mid30,fix:vow,fix:stop,fix:lrwy,fix:nas,fix:fric,fix:shp,fix:mov
$P judge $W bdl O utmos22 $O/utmos22.jsonl --conds ERR:old,EEE:old,fix:shp:old,fix:mov:old
$P judge $W bdl B utmos22 $O/utmos22.jsonl $SUB --conds brk:edge15,brk:mid30,brk:vow,brk:lrwy,brk:stop,brk:nas,brk:fric,hum:edge15,hum:mid30,hum:vow,hum:lrwy,hum:stop,hum:nas,hum:fric,hum:shp,hum:mov
echo ALLDONE
