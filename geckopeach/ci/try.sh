#!/usr/bin/env bash
# No training: today's man 3 says the fixed sentences, and the state counts the legs. It proves the chain and gives the clips "homepage today".
set -eo pipefail
out=$1; state=$2
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$out/state" "$out/net"
n=$(( $(cat "$state/count" 2>/dev/null || echo 0) + 1 ))
if [ "$4" = fault ]; then # the test of a leg that fails: no clips; the second leg fails until 21:12 UTC on 24 December 2026, then it must go on from the first
  if [ "$n" = 2 ] && [ "$(date +%s)" -lt "$(date -d '2026-12-24T21:12:00Z' +%s)" ]; then echo 'fails on purpose'; exit 3; fi
else node "$here/clips.mjs" "$here/../data/net-man3.bin" "$out"; fi
echo "$n" > "$out/state/count"
printf '{"step": %d, "hours": 0, "measures": {}, "stopped": "", "notes": "Homepage today. No training."}\n' "$n" > "$out/result.json"
