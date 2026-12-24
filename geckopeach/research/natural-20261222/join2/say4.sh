#!/bin/bash
# say4.sh <name> <net.bin> <texts.json> [options of join/say.mjs]   four seeds -> join2/e/<name>/s0..s3   (OLD=1: the timing code of the page of 2026-12-23, for its timing file)
cd $(dirname $0); J=/home/user/wt-diff-dl/join2; n=$1; b=$2; t=$3; shift 3; [ -n "$OLD" ] && set -- "$@" src=file://$J/mixA/src/
for s in 0 1 2 3; do [ -f $J/e/$n/s$s/info.json ] || nice -n 10 node ../join/say.mjs $b $t $J/e/$n/s$s seed=$s "$@" | tail -1; done
