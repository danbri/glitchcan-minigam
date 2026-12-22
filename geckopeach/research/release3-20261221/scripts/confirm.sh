#!/bin/bash
# confirm.sh: the confirm step, one lane, resumable (finished renders, UTMOS22 and judges are kept): the man (GC), then woman, boy, girl (GV).
cd "$(dirname "$0")"; J=parakeet-tdt,moonshine-base,hubert-large,whisper-small
for st in fresh arctic; do nice -n 10 python3 conf.py $st GC man 7 $J ../specs/gc.json; ./saveconf.sh; ./save.sh "confirm $st man, seed 7"; done
for v in woman boy girl; do for st in fresh arctic; do nice -n 10 python3 conf.py $st GV-$v $v 7 $J ../specs/final-voices.json; ./saveconf.sh; ./save.sh "confirm $st $v, seed 7"; done; done
