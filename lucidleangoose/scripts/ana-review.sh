#!/usr/bin/env bash
# Run from lucidleangoose on a frozen copy, never on live trainer outputs.
# EXTRA adds a second unseen block. PREVIEW adds the saved overnight actors.
# TOUCH_FILE and RHYTHM_FILE are frozen training logs. ORCHARD_PI is a frozen actor with default gains.
set -eu
dir=${1:?checkpoint directory}
saved=docs/people-body/rummage/checkpoints
splits=(familiar fresh)
if [[ -n ${EXTRA:-} ]]; then splits+=(extra); fi
for task in ${TASKS:-pick bin dance}; do
  variants=(app trial)
  if [[ -n ${PREVIEW:-} && $task != bin ]]; then variants+=(prior); fi
  if [[ -n ${TOUCH_FILE:-} && $task == bin ]]; then
    contact=$(tail -1 "$TOUCH_FILE" | awk '{print $NF}')
    [[ -n $contact ]] || { echo "Missing contact gains" >&2; exit 1; }
    variants+=(touch)
  fi
  if [[ -n ${RHYTHM_FILE:-} && $task == dance ]]; then
    rhythm=$(tail -1 "$RHYTHM_FILE" | awk '{print $NF}')
    [[ -n $rhythm ]] || { echo "Missing rhythm gains" >&2; exit 1; }
    variants+=(rhythm)
  fi
  if [[ -n ${ORCHARD_PI:-} && $task == pick ]]; then variants+=(saved); fi
  for split in "${splits[@]}"; do
    for variant in "${variants[@]}"; do
      (
        unset OFFSET RIM JUNK FAMILY NOISE TOUCH INIT
        case $split in
          fresh) export OFFSET=${FRESH:-905} RIM=0.71 JUNK=2 FAMILY=1 NOISE=709 ;;
          extra) export OFFSET=$EXTRA FAMILY=2 NOISE=${EXTRA_NOISE:-5119} ;;
        esac
        policy=docs/studies/rummage/$task-paths.bin
        if [[ $task == dance ]]; then policy=docs/studies/dance/dance-paths.bin; fi
        case $variant in
          trial) policy="$dir/$task.paths.pi" ;;
          prior)
            policy=$saved/orchard-paths-h03.pi
            if [[ $task == dance ]]; then
              policy=$saved/dance-paths-h02-mixed.pi
              INIT=$(cat "$saved/dance-paths-h02-mixed.json")
              export INIT
            fi ;;
          touch) export TOUCH=1 INIT="$contact" ;;
          saved) policy="$ORCHARD_PI" ;;
          rhythm) policy=$saved/dance-paths-h02-mixed.pi; export INIT="$rhythm" ;;
        esac
        POLICY="$policy" REVIEW=1 node scripts/ana-transfer.mjs "$task"
      ) > "$dir/$task.$split.$variant.jsonl"
    done
  done
done
