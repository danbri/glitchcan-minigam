#!/bin/bash
# run.sh <name> [ctrl.py arguments]: one training -> /home/user/wt-diff-dl/ctrl/run/<name>
W=/home/user/wt-diff-dl; n=$1; shift; mkdir -p $W/ctrl/run/$n; cd $(dirname $0)
TF_CPP_MIN_LOG_LEVEL=2 nice -n 10 python3 ${PY:-ctrl.py} $W/js/js.json $W/ctrl/${DATA:-data.pkl} $W/ctrl/run/$n "$@" > $W/ctrl/run/$n/log.txt 2>&1
