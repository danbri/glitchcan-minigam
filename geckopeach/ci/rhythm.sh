#!/usr/bin/env bash
# One leg of the rhythm learned from the inside values of Kokoro-82M. Record: geckopeach/ci/rhythm/README.md
#   rhythm.sh <out> <state> <minutes> <arm> <seed>
# arm label_<voice>_<k>of<n>   labels without sound for part k of the texts (voice michael, heart, bella, emma); new files go to <out>/share/labels/
# arm h<values>                training of the networks on all labels that are on the branch ml/geckospeach-labels; h192spread also keeps the spread of Kokoro
# arm g<values>                the same with networks that hear the whole sentence (GRU)
set -eo pipefail
out=$(mkdir -p "$1" && cd "$1" && pwd); state=$(mkdir -p "$2" && cd "$2" && pwd); minutes=$3; arm=$4; seed=$5
here=$(cd "$(dirname "$0")" && pwd)/rhythm
work=${RHYTHM_WORK:-${RUNNER_TEMP:-/tmp}/geckospeach-rhythm} # labels and features: too large for the cache of GitHub
keep=${RHYTHM_WORK:-$HOME/.cache/geckospeach-rhythm}         # downloads: texts and the parts of Kokoro
mkdir -p "$out/state" "$work" "$keep"
start=$(date +%s)
export PYTHONDONTWRITEBYTECODE=1 HF_HUB_DISABLE_TELEMETRY=1
if [ -z "$RHYTHM_NO_INSTALL" ]; then
  python3 -m venv "$work/venv"
  # shellcheck disable=SC1091
  . "$work/venv/bin/activate"
  for i in 1 2 3; do pip install -q -r "$here/requirements.txt" && break; [ $i = 3 ] && exit 1; sleep 20; done
  command -v ffmpeg >/dev/null || { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg >/dev/null; }
fi
node --version; python3 --version; nproc
# the labels so far (public, no token)
labels=${RHYTHM_LABELS:-}
get_labels() {
  if [ -n "$RHYTHM_LABELS" ]; then return; fi
  labels=$work/labels/rhythm/labels
  [ -d "$work/labels/.git" ] || git init -q "$work/labels"
  if git -C "$work/labels" fetch -q --depth 1 https://github.com/danbri/glitchcan-minigam.git ml/geckospeach-labels; then git -C "$work/labels" checkout -q -f FETCH_HEAD; else echo "no branch with labels yet"; fi
  mkdir -p "$labels"
}
left() { echo $(( minutes - ($(date +%s) - start) / 60 )); }
case "$arm" in
  label_*)
    [[ "$arm" =~ ^label_(michael|heart|bella|emma)_([1-9])of([1-9])$ ]] || { echo "unknown arm $arm"; exit 2; }
    name=${BASH_REMATCH[1]}; k=${BASH_REMATCH[2]}; n=${BASH_REMATCH[3]}
    case "$name" in michael) voice=am_michael; share=0.2 ;; heart) voice=af_heart; share=0 ;; bella) voice=af_bella; share=0 ;; emma) voice=bf_emma; share=0 ;; esac
    get_labels
    node "$here/texts.mjs" "$keep/texts" "$work/texts.jsonl" $((k - 1)) "$n" "$share" ${RHYTHM_MOST:-}
    python3 "$here/label.py" "$work/texts.jsonl" "$voice" "$name-p$((k - 1))of$n" "$out/share/labels" "$labels" "$(left)" "$keep/kokoro" | tee "$work/label.log"
    node -e '
      const fs = require("fs"), [log, out, voice] = process.argv.slice(1), m = JSON.parse(fs.readFileSync(log, "utf8").trim().split("\n").at(-1))
      const stopped = m.files_left ? "" : "done: all texts of this part have labels"
      fs.writeFileSync(out + "/state/progress.json", JSON.stringify(m))
      fs.writeFileSync(out + "/result.json", JSON.stringify({ hours: m.minutes / 60, measures: m, stopped, notes: "Lengths, pitch and energy from the inside of Kokoro-82M, voice " + voice + ", for sentences of Common Voice (CC0). No sound, no clips." }, null, 1))
    ' "$work/label.log" "$out" "$voice"
    ;;
  h*|g*)
    # shellcheck disable=SC1091
    . "$here/train.sh" ;;
  *) echo "unknown arm $arm"; exit 2 ;;
esac
