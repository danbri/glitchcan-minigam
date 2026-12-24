#!/usr/bin/env bash
# No training: today's man 3 says the fixed sentences, and the state counts the legs. It proves the chain and gives the clips "homepage today".
set -eo pipefail
out=$1; state=$2
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$out/state" "$out/net"
n=$(( $(cat "$state/count" 2>/dev/null || echo 0) + 1 ))
node "$here/clips.mjs" "$here/../data/net-man3.bin" "$out"
echo "$n" > "$out/state/count"
printf '{"step": %d, "hours": 0, "measures": {}, "stopped": "", "notes": "Homepage today. No training."}\n' "$n" > "$out/result.json"
