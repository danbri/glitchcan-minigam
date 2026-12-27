#!/bin/bash
# prep.sh <spk> <fmin> <fmax>: phones, instants (step 1 and 2 of 4) -> /home/user/wt-diff-dl/r3spk/<spk>/
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1; W=/home/user/wt-diff-dl; S=$W/r3spk; H=$(cd $(dirname $0); pwd); s=$1; mkdir -p $S/$s
nice -n 10 python3 $H/prep.py $S/dl/$s.parquet $S/$s/wav --fmin $2 --fmax $3 $([ $s = bdl ] || echo --fresh 50) && nice -n 10 python3 $H/epo.py $S/$s/wav $S/$s/al.npz $2 $3 $([ $s = bdl ] && echo --old $W/ctrl/al.npz)
