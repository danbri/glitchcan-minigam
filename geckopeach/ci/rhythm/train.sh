# Part of rhythm.sh (arm h... or g...): labels -> features -> networks -> measures -> clips. Uses its variables.
[[ "$arm" =~ ^([hg])([0-9]{2,3})(spread)?(heart|bella|emma)?$ ]] || { echo "unknown arm $arm"; exit 2; }
size=${BASH_REMATCH[2]}; spread=${BASH_REMATCH[3]}; who=${BASH_REMATCH[4]:-michael}; gru=; [ "${BASH_REMATCH[1]}" = g ] && gru=--gru
[ -n "$spread" ] && seed=$((seed + 10)) # not the same networks as the arm without it
least=${RHYTHM_LEAST:-$(( minutes < 60 ? 1 : 20 ))} # a short test takes what is there
for (( i = 0; i < 40; i++ )); do # the label legs start at the same time as the first training leg
  get_labels
  have=$(find "$labels" -name "$who-*.xz" | wc -l)
  if (( have >= least || $(left) < minutes / 2 )); then break; fi
  echo "$have label files, waiting"; sleep 120
done
(( have > 0 )) || { echo "no labels: the label legs did not end yet"; exit 3; }
python3 "$here/prep.py" "$labels" "$who-" "$work/rows" ${RHYTHM_FILES:-}
net=$work/rhythm.json
m=$(( $(left) - ${RHYTHM_REST:-20} )); (( m >= 1 )) || m=1
python3 "$here/train.py" "$work/rows" "$state" "$out/state" "$net" --who "$who" $gru --h "$size" --seed "$seed" --minutes "$m" --epochs "${RHYTHM_EPOCHS:-60}" | tee "$work/train.log"
if [ -n "$spread" ]; then node "$here/bank.mjs" "$work/rows/held.jsonl" "$net" "$net.spread" && mv "$net.spread" "$net"; fi
man=$here/../../data/prosody-man.json
node "$here/measure.mjs" "$work/rows/held.jsonl" "$work/measure.json" "man=$man" "manmean=$man;{\"spread\":[0,0,0],\"gain\":1}" "new=$net"
mkdir -p "$out/net"; cp "$net" "$out/net/rhythm.json"
node "$here/finish.mjs" "$out" "$state" "$work/measure.json" "$work/rows/set.json" "$work/train.log" "$arm" "$who" $(( ($(date +%s) - start) / 60 ))
if [ "$who" = michael ]; then sound=(net-man3.bin); else sound=(net-voices.bin voice=woman rate=1 pitch=1); fi # man 3, or woman 2 of the homepage, with the rate and pitch of the page
node "$here/../clips.mjs" "$here/../../data/${sound[0]}" "$out" "pros=$net" "${sound[@]:1}"
