#!/bin/bash
# say4.sh <weights.bin> <voice or -> <name> [texts.json] [out dir]: four readings (seeds 0 to 3) from text by the page's code -> <out dir>/<name>-s0 .. -s3
cd $(dirname $0)/../join; T=${4:-/home/user/wt-diff-dl/port/val-text.json}; O=${5:-/home/user/wt-diff-dl/r3spk/v}; mkdir -p $O; v=""; [ "$2" != - ] && v="voice=$2"
for s in 0 1 2 3; do nice -n 10 node say.mjs $1 $T $O/$3-s$s seed=$s $v > /dev/null || exit 1; done; echo $3 ready
