#!/bin/bash
# One leg of the training of the SOUND of man 3 on a runner (contract: README.md of this folder; record: sound/README.md).
#   sound.sh <out> <state> <minutes> <arm> <seed>      arms: control | disc | discx (sound/train.py). STEPS=<n>: at most n steps (tests)
set -euo pipefail
out=$(realpath -m "$1"); state=$(realpath -m "$2"); minutes=$3; arm=$4; seed=$5
here=$(cd "$(dirname "$0")" && pwd); G=$here/..; N=$G/research/natural-20261222; W=/home/user/wt-diff-dl; t0=$(date +%s)
mkdir -p "$out/state" "$out/clips" "$out/net" "$state" ~/.cache/geckospeach-sound
cp -n "$state"/* "$out/state/" 2>/dev/null || true   # a leg that fails must not lose the last state
if [ -s "$state/result.json" ] && grep -q '"stopped": *"[^"]' "$state/result.json"; then echo "this arm has stopped"; cp "$state/result.json" "$out/result.json"; exit 0; fi
lscpu | grep -E "Model name|^CPU\(s\)"; free -g | head -2
# 1. programs, fixed versions
py=$(ls -d /opt/hostedtoolcache/Python/3.13.*/x64/bin/python3 2>/dev/null | tail -1 || true); py=${py:-$(command -v python3.13 || command -v python3)}
if [ -z "${PYTHON:-}" ]; then "$py" -m venv ~/venv-sound; PYTHON=~/venv-sound/bin/python3; "$PYTHON" -m pip install -q jax==0.12.2 jaxlib==0.12.2 optax==0.2.9 numpy==2.5.3 scipy==1.18.1 soundfile==0.14.0 pyarrow==26.0.1; fi
command -v ffmpeg >/dev/null || { sudo apt-get -qq update; sudo apt-get -qq install -y ffmpeg; } >/dev/null 2>&1 || echo "no ffmpeg"
export TF_CPP_MIN_LOG_LEVEL=2 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MALLOC_ARENA_MAX=4
# 2. data and the kernel of the tube (made for this processor)
[ -w /home/user ] || { sudo mkdir -p /home/user; sudo chown "$(id -u)" /home/user; }; mkdir -p $W
gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC "$N/diff/scripts/tract.c" -o $W/tract.so -lm
"$PYTHON" "$here/sound/data.py"
# 3. training. The rest of the leg needs about 12 minutes (measures, clips); short tests get the time that they ask for
rest=$(( minutes > 60 ? 15 : 0 )); left=$(( minutes - rest - ($(date +%s) - t0) / 60 )); (( left > 1 )) || left=1
"$PYTHON" "$here/sound/train.py" "$out" "$state" $left "$arm" "$seed" ${STEPS:+--steps $STEPS}
# 4. the network in the format of the page, clips by the page's engine with the rate and pitch of the homepage, measures. A fault here does not lose the training
"$PYTHON" "$G/tools/export-net.py" "$out/ema.pkl" "$out/net/net-man3.bin" --bits 8 --voices "$here/sound/man3.json" | cut -c1-200
texts=$here/texts.json; [ -s "$texts" ] || texts=$here/sound/texts.json
node "$N/join/say.mjs" "$out/net/net-man3.bin" "$texts" "$out/wav" seed=0 voice=man rate=1.3 pitch=0.8 || echo "clips failed"
"$PYTHON" "$here/sound/measure.py" "$out/ema.pkl" "$out/measure.json" || echo "measures failed"
node "$here/sound/result.mjs" "$out"
cp "$out/result.json" "$out/state/result.json"; rm -rf "$out/ema.pkl"; ls -la "$out" "$out"/{state,clips,net}; echo "leg ready after $(( ($(date +%s) - t0) / 60 )) minutes"
