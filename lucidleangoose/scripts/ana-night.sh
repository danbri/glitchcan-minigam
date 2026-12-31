#!/usr/bin/env bash
# From lucidleangoose. One shared four-core budget, one checkpoint per skill.
set -eu
dir=${1:?supply a checkpoint directory}
end=${2:?supply the stop time as Unix seconds}
mkdir -p "$dir"
exec 9>"$dir/training.lock"
flock -n 9 || { echo 'Training already running'; exit 0; }
cargo build --release --locked --manifest-path rummage/Cargo.toml --features paths --bin train3 --bin dance3
practice() {
  local task=$1 bin=train3 threads=1 policy="docs/studies/rummage/$1-paths.bin" prefix="$dir/$1" seed=$2
  case "$task" in
    bin) export STATE=1 GROW=1 CALM=0.55; threads=2 ;;
    pick) export TREE=1 GROW=1 CALM=0.55 ;;
    dance) bin=dance3; policy=docs/studies/dance/dance-paths.bin; export CAP=-2.1,-2.5 ;;
  esac
  export PATH_BATCH=96
  PATH_GAINS=$(node --input-type=module -e "import {gains} from './src/engine/ana/transfer.js';console.log(gains.$task.join(','))")
  export PATH_GAINS
  cp "$policy" "$prefix.start.pi"
  local resume="$prefix.start"
  if [[ -s $prefix.paths.pi && -s $prefix.paths.vf ]]; then resume="$prefix.paths"; fi
  local left=$((end-$(date +%s)))
  if ((left<60)); then return; fi
  echo "$task starting from $resume until $end"
  timeout "$left" "rummage/target/release/$bin" "$prefix" "$((left/60))" "$seed" "$threads" "$resume" || [[ $? == 124 ]]
}
practice bin 423 >>"$dir/bin.stdout" 2>&1 & b=$!
practice pick 424 >>"$dir/pick.stdout" 2>&1 & p=$!
practice dance 425 >>"$dir/dance.stdout" 2>&1 & d=$!
wait "$b"; wait "$p"; wait "$d"
