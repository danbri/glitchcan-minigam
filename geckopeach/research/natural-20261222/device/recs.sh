#!/bin/bash
# recorded times and pitch, V: recordings and networks -> scratch rec/<name>
cd $(dirname $0); W=/home/user/wt-diff-dl/device; export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1; S=/home/user/wt-diff-dl/signal
N="nice -n 10 env XLA_FLAGS=--xla_cpu_multi_thread_eigen=false"
for q in a0:../signal/nets a1:../signal/nets h0:../signal/nets h1:../signal/nets g0:../g4man/nets g1:../g4man/nets; do n=${q%%:*}; [ -d $W/rec/$n ] || $N python3 ../r3net/render3.py ${q##*:}/$n.pkl $S/data-rel2.pkl $W/rec/$n val; done
[ -d $W/rec/man ] || $N python3 -c "
import pickle,os,sys,json; sys.path[:0]=['../ctrl','../r3net']
import soundfile as sf
from ctrl import split
D=pickle.load(open('$S/data-rel2.pkl','rb')); U=json.load(open('/home/user/wt-diff-dl/ctrl/usable.json')); _,va,te=split(D,U,1); os.makedirs('$W/rec/man'); [sf.write(f'$W/rec/man/{i}.wav',D[i]['x'],16000,subtype='FLOAT') for i in va]; print(len(va), max(D[i]['dur'] for i in va))"
echo RECS
