#!/usr/bin/env bash
# One leg of the work "from text to the sound picture" (record: geckopeach/research/text-20261229/README.md).   text.sh <out> <state> <minutes> <arm> <seed>
# arm pics_<k>of<n>   Kokoro's sound for the labels of the rhythm work, as pictures of 40 bands (no sound is kept) -> <out>/share/pics/
# arm t | tmove       the network T on all pictures; tmove also has a cost for the local movement -> <out>/net/net.npz, numbers
# arm hear | direct   one new person (Kokoro am_michael) learns to drive the engine: with his picture, or without it (the control)
# TEXT_PICS: a folder with pictures that are there already. TEXT_SPEECH: minutes for making speech in the arms hear and direct (default 24).
set -eo pipefail
out=$(mkdir -p "$1" && cd "$1" && pwd); state=$(mkdir -p "$2" && cd "$2" && pwd); minutes=$3; arm=$4; seed=$5
here=$(cd "$(dirname "$0")" && pwd); G=$here/..; T=$G/research/text-20261229; S=$T/scripts; N=$G/research/natural-20261222; W=/home/user/wt-diff-dl
work=${TEXT_WORK:-${RUNNER_TEMP:-/tmp}/geckospeach-text}; mkdir -p "$out/state" "$out/net" "$work"; start=$(date +%s)
left() { echo $(( minutes - ($(date +%s) - start) / 60 )); }
export PYTHONDONTWRITEBYTECODE=1 HF_HUB_DISABLE_TELEMETRY=1 OPENBLAS_NUM_THREADS=1 TF_CPP_MIN_LOG_LEVEL=2 KOKORO_WORK=$work/kokoro/
if [ -z "$TEXT_NO_INSTALL" ]; then
  python3 -m venv "$work/venv"; . "$work/venv/bin/activate"
  for i in 1 2 3; do pip install -q -r "$here/rhythm/requirements.txt" pyarrow==26.0.1 && break; [ $i = 3 ] && exit 1; sleep 20; done
  command -v ffmpeg >/dev/null || { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg >/dev/null; }
fi
nproc; grep -m1 'model name' /proc/cpuinfo || true
labels() { [ -d "$work/labels/.git" ] || git init -q "$work/labels"; git -C "$work/labels" fetch -q --depth 1 https://github.com/danbri/glitchcan-minigam.git ml/geckospeach-labels; git -C "$work/labels" checkout -q -f FETCH_HEAD; LAB=$work/labels/rhythm/labels; }
[ -w /home/user ] || { sudo mkdir -p /home/user; sudo chown "$(id -u)" /home/user; }; mkdir -p $W/signal $W/kokoro
export TRACT_SO=$work/tract.so; gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC "$N/diff/scripts/tract.c" -o "$TRACT_SO" -lm
sets() { for k in dev listen; do python3 "$S/say.py" "$S/$k.json" "$work/say-$k.pkl" --threads 4 | tail -1; done; }  # 20 sentences to look at during the training, 15 for the ear; never trained
result() { python3 - "$out" "$1" <<'P'
import json, sys, os
out, stop = sys.argv[1:]; f = out + '/numbers.json'; q = json.load(open(f)) if os.path.exists(f) else {}; m = q.get('measures') or {k + '_' + a: b for k, v in (q.get('last') or {}).items() if isinstance(v, dict) for a, b in v.items()}
json.dump(dict(step=(q.get('last') or q).get('step', 1), measures=m, stopped=stop, notes=json.dumps(q.get('about', ''))[:700]), open(out + '/result.json', 'w'), indent=1)
P
echo '{}' > "$out/state/none.json"; }
case "$arm" in
  pics_*)
    [[ "$arm" =~ ^pics_([1-9][0-9]*)of([1-9][0-9]*)$ ]] || { echo "unknown arm $arm"; exit 2; }
    labels; python3 "$S/speech.py" "$LAB" "$out/share/pics" $((BASH_REMATCH[1] - 1)) "${BASH_REMATCH[2]}" $(( $(left) - 3 )) --procs 4 | tee "$work/speech.log"
    tail -1 "$work/speech.log" | python3 -c 'import json,sys; json.dump(dict(measures=json.loads(sys.stdin.read())), open(sys.argv[1], "w"))' "$out/numbers.json"; result "one part" ;;
  t|tmove)
    labels; sets; pics=${TEXT_PICS:-$work/labels/text/pics}
    python3 "$S/tnet.py" train "$out" $(( $(left) - 6 )) "$seed" --pics "$pics/pics-*.xz" --dev "$work/say-dev.pkl" --predict "$work/say-listen.pkl,$work/say-dev.pkl" $([ "$arm" = tmove ] && echo --move 0.25) --every 2000
    mv "$out"/net.npz "$out"/pred-*.pkl "$out/net/"; result "one run" ;;
  hear|direct)
    labels; python3 "$S/cvtexts.py" "$LAB" "$work/texts.json" h 0 24; sets
    for k in 0 1 2 3; do python3 "$S/say.py" "$work/texts.json" "$work/say-$k.pkl" --threads 1 --part $k/4 --minutes "${TEXT_SPEECH:-24}" > "$work/say-$k.log" & done; wait; tail -n 1 "$work"/say-*.log
    python3 "$S/base.py"
    D=""; for k in 0 1 2 3; do python3 "$S/person.py" "$work/say-$k.pkl" "$work/mic-$k.pkl" --procs 4 --shift -0.8096590042114258; D=$D,$work/mic-$k.pkl; done
    for k in dev listen; do python3 "$S/person.py" "$work/say-$k.pkl" "$work/$k.pkl" --procs 4 --shift -0.8096590042114258; done
    pred=""; if [ -n "$TEXT_NET" ] && [ "$arm" = hear ]; then for k in 0 1 2 3; do mkdir -p "$work/p$k"; python3 "$S/tnet.py" predict "$TEXT_NET" "$work" "$work/say-$k.pkl"; pred=$pred,$work/pred-say-$k.pkl; done; python3 "$S/tnet.py" predict "$TEXT_NET" "$work" "$work/say-dev.pkl"; pred="--pred ${pred#,},$work/pred-say-dev.pkl"; fi
    from=$([ "$arm" = hear ] && echo "--start $T/data/hear-90.npz" || true)
    OMP_NUM_THREADS=1 python3 "$S/voice.py" "$out" "$state" $(( $(left) - 8 )) "$arm" "$seed" --data "${D#,}" --dev "$work/dev.pkl" $from --person rms --sections 48 --every 500 $pred
    cp "$out/ema.pkl" "$out/net/$arm.pkl"; python3 "$S/clips.py" "$work/dev.pkl" "$work/cd" "$arm=$out/ema.pkl:mic:48" | tail -1; python3 "$S/clips.py" "$work/listen.pkl" "$work/cl" "$arm=$out/ema.pkl:mic:48" | tail -1
    cp -r "$work/cl/clips" "$out/heard"; python3 - "$work" "$out" "$arm" <<'P'
import json, sys; w, o, a = sys.argv[1:]; t = json.load(open(o + '/train.json')); q = {k: json.load(open(f'{w}/{d}/numbers.json'))[a]['mean'] for k, d in (('dev', 'cd'), ('listen', 'cl'))}; json.dump(dict(step=t['step'], about={k: v for k, v in t.items() if k != 'hist'}, measures={f'{k}_{m}': x for k, v in q.items() for m, x in v.items()}, hist=t['hist']), open(o + '/numbers.json', 'w'), indent=1)
P
    result "" ;;
  *) echo "unknown arm $arm"; exit 2 ;;
esac
echo "leg ready after $(( ($(date +%s) - start) / 60 )) minutes"
