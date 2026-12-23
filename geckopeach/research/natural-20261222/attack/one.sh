#!/bin/bash
# one.sh <cond p|s|q> <iters> <id>
W=/tmp/claude-0/s/771556418488/scratchpad/atk; export TRACT_SO=$W/tract.so JAXCACHE=$W/jc TF_CPP_MIN_LOG_LEVEL=2 SRC=$([ $1 = s ] && echo wv)
export XLA_FLAGS="--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1"
T=$1-$2; mkdir -p $W/fit/$T; [ -s $W/fit/$T/$3.pkl ] && exit 0; cd $W/$1
nice -n 10 python3 fit.py /home/user/wt-diff-dl/js/js.json /home/user/wt-diff-dl/bdl/$3.wav $W/fit/$T/$3 --cond a --iters $2 --lr $([ $2 = 250 ] && echo .055 || echo .04) > $W/fit/$T/$3.log 2>&1
