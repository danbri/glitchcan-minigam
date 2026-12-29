#!/usr/bin/env bash
# One leg of the work "from text to the sound picture" (record: geckopeach/research/text-20261229/README.md).   text.sh <out> <state> <minutes> <arm> <seed>
# arm pics_<k>of<n>   Kokoro's sound for the labels of the rhythm work, as pictures of 40 bands (no sound is kept) -> <out>/share/pics/
# arm t | tmove       the network T on all pictures; tmove also has a cost for the local movement -> <out>/net/net.npz, numbers
# arm hear | direct   one new person (Kokoro am_michael) learns to drive the engine: with his picture, or without it (the control)
# arm chain           as hear, but half of the crops hear the pictures of T (run t-0) for sentences that T never learned; starts from hear-<seed>
# arm beat            as hear, but starts from TEXT_START (or nets/hear2-48min.pkl) and learns with the breath that beats and the closing corner (research/pulse-20261229)
# TEXT_PICS: a folder with pictures that are there already. TEXT_MOST: sentences for the arms hear, direct and chain (1200, about 90 minutes of speech; the same in all runs); TEXT_SPEECH: at most so many minutes for making it (60).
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
  hear|direct|chain|beat)
    raw=https://raw.githubusercontent.com/danbri/glitchcan-minigam/ml/geckospeach-results/text
    newest() { for n in 9 8 7 6 5 4 3 2 1; do curl -sfL -o "$3" "$raw/$1/leg-$n/net/$2" && { echo "$1, part $n"; return; }; done; echo "no result of $1"; exit 3; }
    labels; python3 "$S/cvtexts.py" "$LAB" "$work/texts.json" h 0 24 "${TEXT_MOST:-1200}"; sets
    for k in 0 1 2 3; do python3 "$S/say.py" "$work/texts.json" "$work/say-$k.pkl" --threads 1 --part $k/4 --minutes "${TEXT_SPEECH:-60}" > "$work/say-$k.log" & done; wait; tail -n 1 "$work"/say-*.log
    python3 "$S/base.py"
    D=""; for k in 0 1 2 3; do python3 "$S/person.py" "$work/say-$k.pkl" "$work/mic-$k.pkl" --procs 4 --shift -0.8096590042114258; D=$D,$work/mic-$k.pkl; done
    for k in dev listen; do python3 "$S/person.py" "$work/say-$k.pkl" "$work/$k.pkl" --procs 4 --shift -0.8096590042114258; done
    pred=""; from="--person rms"; to=$arm; TEXT_NET=${TEXT_NET:-$T/nets/tmove-14h.npz}
    [ "$arm" = direct ] || python3 "$S/tnet.py" predict "$TEXT_NET" "$work" "$work/say-dev.pkl,$work/say-listen.pkl"
    case "$arm" in
      hear) from="$from --start $T/data/hear-90.npz" ;;
      beat) to=hear; from="--person mic --start ${TEXT_START:-$T/nets/hear2-48min.pkl} --engine $G/research/pulse-20261229/data/rule.json" ;;
      chain) to=hear; TEXT_START=${TEXT_START:-$work/start.pkl}; [ -f "$TEXT_START" ] || newest "hear-$seed" hear.pkl "$TEXT_START"; from="--person mic --start $TEXT_START"
        python3 "$S/tnet.py" predict "$TEXT_NET" "$work" "$work/say-0.pkl,$work/say-1.pkl,$work/say-2.pkl,$work/say-3.pkl"
        pred="--pred $work/pred-say-0.pkl,$work/pred-say-1.pkl,$work/pred-say-2.pkl,$work/pred-say-3.pkl,$work/pred-say-dev.pkl" ;;
    esac
    OMP_NUM_THREADS=1 python3 "$S/voice.py" "$out" "$state" $(( $(left) - 8 )) "$to" "$seed" --data "${D#,}" --dev "$work/dev.pkl" $from --sections 48 --every 500 $pred
    cp "$out/ema.pkl" "$out/net/$arm.pkl"
    # text = T (or no picture for direct) at Kokoro's times, but with the pulses, voicing and releases of his RECORDING; rule = the same with those three by rule, as the page has them; true = the network hears Kokoro's own sound (the ceiling)
    for k in dev listen; do set -- "text=$out/ema.pkl:mic:48"; [ "$arm" = direct ] || set -- "text=$out/ema.pkl:mic:48:pic=$work/pred-say-$k.pkl" "true=$out/ema.pkl:mic:48"; set -- "$@" "rule=${1#text=}:rule=$work/say-$k.pkl"; python3 "$S/clips.py" "$work/$k.pkl" "$work/c-$k" "$@"; done
    cp -r "$work/c-listen/clips" "$out/heard"; python3 - "$work" "$out" "$arm" <<'P'
import json, sys; w, o, a = sys.argv[1:]; t = json.load(open(o + '/train.json')); q = {f'{k}_{n}': v['mean'] for k in ('dev', 'listen') for n, v in json.load(open(f'{w}/c-{k}/numbers.json')).items()}; json.dump(dict(step=t['step'], about={k: v for k, v in t.items() if k != 'hist'}, measures={f'{k}_{m}': x for k, v in q.items() for m, x in v.items()}, hist=t['hist']), open(o + '/numbers.json', 'w'), indent=1)
P
    result "" ;;
  *) echo "unknown arm $arm"; exit 2 ;;
esac
echo "leg ready after $(( ($(date +%s) - start) / 60 )) minutes"
