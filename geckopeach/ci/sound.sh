#!/bin/bash
# One leg of the training of the SOUND of man 3 on a runner (contract: README.md of this folder; record: sound/README.md).
#   sound.sh <out> <state> <minutes> <arm> <seed>      arms: control | disc | discx | band | period | hear (sound/train.py). proof = the test of restart and data
set -euo pipefail
out=$(realpath -m "$1"); state=$(realpath -m "$2"); minutes=$3; arm=$4; seed=$5
here=$(cd "$(dirname "$0")" && pwd); G=$here/..; N=$G/research/natural-20261222; W=/home/user/wt-diff-dl; t0=$(date +%s)
mkdir -p "$out/state" "$out/clips" "$out/net" "$state" ~/.cache/geckospeach-sound
cp -n "$state"/* "$out/state/" 2>/dev/null || true   # a leg that fails must not lose the last state
lscpu | grep -E "Model name|^CPU\(s\)"; free -g | head -2
# 1. programs, fixed versions, apart from those of the judge
if [ -z "${PYTHON:-}" ]; then python3 -m venv ~/venv-sound; PYTHON=~/venv-sound/bin/python3; "$PYTHON" -m pip install -q jax==0.12.2 jaxlib==0.12.2 optax==0.2.9 numpy==2.5.3 scipy==1.18.1 soundfile==0.14.0 pyarrow==26.0.1; fi
export TF_CPP_MIN_LOG_LEVEL=2 OPENBLAS_NUM_THREADS=1 MALLOC_ARENA_MAX=4
JAXCACHE=~/.cache/geckospeach-jax/$(grep -m1 ^flags /proc/cpuinfo | sha256sum | cut -c1-12); export JAXCACHE   # compiled programs, one folder for each kind of processor
# 2. data and the kernel of the tube (made for this processor)
[ -w /home/user ] || { sudo mkdir -p /home/user; sudo chown "$(id -u)" /home/user; }; mkdir -p $W
gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC "$N/diff/scripts/tract.c" -o $W/tract.so -lm
"$PYTHON" "$here/sound/data.py"
train() { OMP_NUM_THREADS=1 "$PYTHON" "$here/sound/train.py" "$@"; }
if [ "$arm" = weigh ]; then # a test: the size of the gradients of the extra goals
  train "$out" "$state" 0 control 0 --weigh | tee "$out/hash.txt"; train "$out" "$state" 60 control 0 --steps 1 --plain
elif [ "$arm" = speed ]; then # a test: one run of the engine for each crop against two
  p=$(mktemp -d); for x in "--slow" ""; do train "$p/x$x" "$p/none" 60 disc 0 --steps 150 --every 50 --plain $x; train "$p/y$x" "$p/none" 60 control 0 --steps 150 --every 50 --plain $x; done
  "$PYTHON" "$here/sound/same.py" "$p/x--slow" "$p/x" "$out/train.json"; cp "$p/x/state/state.pkl" "$out/state/"; cp "$p/x/ema.pkl" "$out/"
elif [ "$arm" = judges ]; then # a test: can the six discriminators learn to tell the voice of today from the recordings, and at which rate? The voice is frozen
  if [ "$seed" = 0 ]; then q=plan:1e-5:16:voice,ten:1e-4:16:voice,thirty:3e-4:16:voice,hundred:1e-3:16:voice; else q=equal:3e-4:16:equal,defect:3e-4:16:defect,wide:3e-4:32:voice,wide10:1e-4:32:voice; fi
  train "$out" "$state" 0 disc 0 --slow --steps 1000 --judges "$q"; train "$out" "$state" 60 control 0 --steps 1 --plain --slow
elif [ "$arm" = switch ]; then # a test: the gate of the discriminators opens and shuts each 25 steps from step 60, with a restart, and two waves that are not finite
  p=$(mktemp -d); x="--slow --plain --every 25 --warm 60 --ramp 40 --open .3 --shut .7 --poison 40 150"; train "$p/a" "$p/none" 60 judge 1 --steps 180 $x; train "$p/b" "$p/a/state" 60 judge 1 --steps 100 $x; cp "$p/b/state/state.pkl" "$out/state/"; cp "$p/b/ema.pkl" "$p/b/train.json" "$out/"
elif [ "$arm" = proof ]; then # a test, not an arm: 40 steps at once against 20 + 20 through the files of the state, on this processor
  p=$(mktemp -d); train "$out" "$state" 0 disc 0 --hash 10 | tee "$out/hash.txt"
  train "$p/a" "$p/none" 60 disc 0 --steps 40 --every 20 --plain; train "$p/b" "$p/none" 60 disc 0 --steps 20 --every 20 --plain; train "$p/c" "$p/b/state" 60 disc 0 --steps 20 --every 20 --plain
  "$PYTHON" "$here/sound/same.py" "$p/a" "$p/c" "$out/train.json"; cp "$p/c/state/state.pkl" "$out/state/"; cp "$p/c/ema.pkl" "$out/"
else
  # 3. training. The rest of the leg needs about 15 minutes (measures, clips)
  rest=$(( minutes > 60 ? 15 : 0 )); left=$(( minutes - rest - ($(date +%s) - t0) / 60 )); (( left > 1 )) || left=1
  train "$out" "$state" $left "$arm" "$seed" --slow
fi
touch "$out/state.ok"   # from here on the training of this leg is safe
# 4. the network in the format of the page, clips by the page's engine, measures. A fault here does not lose the training
if [ "$arm" = hear ]; then # this network needs a recording: no file for the page; clips of recorded held-out sentences; its weights go to the results branch (float32), so they do not expire
  h=$(mktemp -d); { OMP_NUM_THREADS=1 "$PYTHON" "$here/sound/heard.py" "$out/ema.pkl" "$h" && node "$here/sound/heard.mjs" "$h" "$out"; } || echo "clips failed"
  "$PYTHON" "$here/sound/plain.py" "$out/ema.pkl" "$out/net/hear.npz"
else
"$PYTHON" "$G/tools/export-net.py" "$out/ema.pkl" "$out/net/net-man3.bin" --bits 8 --voices "$here/sound/man3.json" | cut -c1-200
( cd "$here/../.." && node "$here/clips.mjs" "$out/net/net-man3.bin" "$out" voice=man ) || echo "clips failed"
fi
OMP_NUM_THREADS=1 "$PYTHON" "$here/sound/measure.py" "$out/ema.pkl" "$out/measure.json" || echo "measures failed"
node "$here/sound/result.mjs" "$out"; mv "$out/ema.pkl" "$out/state/ema.pkl"
echo "leg ready after $(( ($(date +%s) - t0) / 60 )) minutes"
