#!/bin/bash
# Checks of a dancer that are too heavy for a busy machine; run by the job dance-check of muscle-practice.yml, one part for each seed. With minutes 10, 20, 30, 40 the parts from 11, 21, 31, 41 on run. dance-check.sh <part>
set -e; [ $((${MINUTES:-1} % 10)) = 0 ] && set -- $(($1 + MINUTES)); P=../docs/people-body/dance; T=$P/steps/teacher.txt
case $1 in
  11) cargo build --release --example still 2>&1 | tail -3; for f in $P/final.pi $P/steps/v5.pi $P/steps/w1.pi $P/steps/x6.pi $P/steps/y1.pi; do ./target/release/examples/still $f; done; ./target/release/examples/still $P/steps/v5.pi $T ;;
  12) for set in page practice; do TEACH=$(cat $T) ./target/release/dancefeat3 $P/steps/v5.pi 40 4 $set 60; done; for n in final steps/x6 steps/x4 steps/x3; do echo "push, $n"; PUSH=14 ./target/release/dancefeat3 $P/$n.pi 40 4 page 60; done ;;
  13) cargo build --release --example still 2>&1 | tail -3; for f in $P/final.pi $P/steps/w1.pi $P/steps/x6.pi; do ./target/release/examples/still $f - 1; done
     for g in 2.5,2.5,1.0,0.12,0.25 2.5,2.5,0.3,0.12,0.25 2.5,1.0,0.3,0.12,0.25 2.5,1.0,0.3,0.06,0.25 2.5,0.5,0.15,0.06,0.35 2.5,2.5,1.0,0.03,0.25 1.5,0.6,0.2,0.12,0.35 1.5,0.6,0.2,0.05,0.35; do echo "== gains $g"; ARMG=$g ./target/release/examples/still $P/steps/v5.pi $T 1 | grep -E "music|1.5 s|2.0 s|3.0 s|stop"; done ;;
  14) for set in page practice; do TEACH=$(cat $T) ./target/release/dancefeat3 $P/steps/v5.pi 40 4 $set 60; ./target/release/dancefeat3 $P/final.pi 40 4 $set 60; done ;;
  21|22|23|24|25|26) # the teacher of stage 11: straight knees in the middle of a step and between two steps (RISE, step.rs), less constant bend (sixth number of the teacher)
     r=(0.015,0 0.022,0 0.022,0.01 0.022,0.02 0.022,0.01 0.022,0.02); k=(0.4 0.4 0.4 0.4 0.1 0.1); n=$(($1 - 21)); export TWIST=0.2,1.5 RISE=${r[$n]}; t=$(awk -F, -v OFS=, -v k=${k[$n]} '{$6 = k; print}' $T); echo "== rise $RISE, knees ${k[$n]}, teacher $t"
     for set in app practice; do TEACH=$t ./target/release/dancefeat3 $P/steps/v5.pi 84 4 $set 60; done ;;
  1|2|3|4|5|6) # confirmation of stage 10, seed 2, on music that no choice has used (rule: docs/people-body/dance.md, "Stage 10"), beside the live network
     case $1 in 1) bash dance-page/songs.sh $P/steps/a2.pi 1001 120;; 2) bash dance-page/songs.sh $P/steps/a2.pi 1121 120;; 3) bash dance-page/songs.sh $P/final.pi 1001 120;; 4) bash dance-page/songs.sh $P/final.pi 1121 120;;
     5) cargo build --release --example falls 2>&1 | tail -1; for n in steps/a2 final; do for set in page practice; do FROM=1000 ./target/release/examples/falls $P/$n.pi 160 4 $set; done; done;;
     6) for n in final steps/a2; do ./target/release/dancefeat3 $P/$n.pi 42 4 app 60; done;; esac ;;
  41|42|43|44|45|46) # choice: songs 1 to 240 of the app for the best of stages 7, 9 and 10 (songs.sh; watch.mjs takes a new seed of her noise for each process)
     l=(a1 a2 a6 x6 z5 z6); n=${l[$(($1 - 41))]}; bash dance-page/songs.sh $P/steps/$n.pi 1 60; bash dance-page/songs.sh $P/steps/$n.pi 61 180
     case $1 in 41) bash dance-page/songs.sh $P/steps/a3.pi 1 60;; 42) bash dance-page/songs.sh $P/steps/a4.pi 1 60;; esac ;;
  51) # pictures of the live network and the candidate (CANDIDATE.txt: its name, and its longest leg if the program of the page has another one): the same songs, 8 moments over 16 beats, from the front and from the side; Chrome of the machine, drawn in software
     git -C ../.. sparse-checkout add trees/vendor; ls ../../trees/vendor | head -3; read n leg < $P/steps/CANDIDATE.txt; cp "$P/steps/$n.pi" /tmp/new.pi; old=$(realpath ../docs/studies/dance/dance.wasm); if [ -n "$leg" ]; then sed -i "s/^const LONG: f64 = .*/const LONG: f64 = $leg;/" src/d3/step.rs; rustup target add wasm32-unknown-unknown >/dev/null 2>&1; RUSTFLAGS="" cargo build --release --manifest-path dance-page/Cargo.toml --target wasm32-unknown-unknown --target-dir target/web 2>&1 | tail -1; new=$(realpath target/web/wasm32-unknown-unknown/release/dance_page.wasm); else new=$old; fi; (cd /tmp && npm i playwright --no-save >/dev/null 2>&1); export PW=/tmp/node_modules/playwright EXE=$(command -v google-chrome) SCALE=2; o=${GITHUB_WORKSPACE:-/tmp}/out/pictures; mkdir -p $o
     while read name fam seed bpm; do for who in live new; do f=$(realpath $P/final.pi); w=$old; [ $who = new ] && { f=/tmp/new.pi; w=$new; }; WASMF=$w NAME=$name-$who node dance-page/scenes.cjs $o $f $fam $seed $bpm phrase 12 8 $(awk "BEGIN{print 120/$bpm}"); done; done <<< "touch 4 9 124
low 6 3 92
tall 1 4 108
fast 3 7 140"; ls $o | wc -l ;;
  52) read n leg < $P/steps/CANDIDATE.txt; for n in final steps/$n; do [ $n != final ] && export LEG=${leg:-0.855}; for set in page practice app; do ./target/release/dancefeat3 $P/$n.pi 42 4 $set 60; done; done ;;
  31|32|33) # why she falls with the music of the app: the last 1.7 s of each fall
     l=(steps/z1 steps/z2 steps/z6); cargo build --release --example falls 2>&1 | tail -2; ./target/release/examples/falls $P/${l[$(($1 - 31))]}.pi 420 4 app ;;
  61|62|63|64|65|66) # tables of a stage from the branch of the results: steps/STAGE.txt has the folder there, then the longest leg of each seed; one part for each seed
     read run legs < $P/steps/STAGE.txt; n=$(($1 - 60)); l=($legs); git fetch -q --depth 1 origin ml/results; git show FETCH_HEAD:$run/seed-$n/policy.pi > /tmp/new.pi; export LEG=${l[$((n - 1))]}; echo "== $run seed $n leg $LEG"; o=${GITHUB_WORKSPACE:-/tmp}/out; cargo build --release --example spin 2>&1 | tail -1; for h in 0 ${CURE:-0.5}; do export SPIN=$h; mkdir -p $o/spin$h; for set in page practice app; do ./target/release/dancefeat3 /tmp/new.pi 42 4 $set 60 | tee $o/spin$h/table-$set.txt; ./target/release/examples/spin /tmp/new.pi 168 4 $set | tee $o/spin$h/spin-$set.txt; done; done ;;
  71|72|73|74|75|76) # the last test of a candidate (CANDIDATE.txt) beside the live network, on songs that no choice has used: 1241 to 1480 (rule: docs/people-body/dance.md)
     read n leg < $P/steps/CANDIDATE.txt; if [ $1 -le 72 ]; then sed -i "s/^const LONG: f64 = .*/const LONG: f64 = $leg;/" src/d3/step.rs; rustup target add wasm32-unknown-unknown >/dev/null 2>&1; RUSTFLAGS="" cargo build --release --manifest-path dance-page/Cargo.toml --target wasm32-unknown-unknown --target-dir target/web 2>&1 | tail -1; export WASM=$(realpath target/web/wasm32-unknown-unknown/release/dance_page.wasm); f=$P/steps/$n.pi; else f=$P/final.pi; fi; cat src/d3/step.rs | grep "^const LONG"
     case $1 in 71|73) bash dance-page/songs.sh $f 1241 120;; 72|74) bash dance-page/songs.sh $f 1361 120;; esac ;;
  81|82|83|84|85) # how much of the moment that the friction holds may the hip of the standing leg use: stage 12 part 2 (b2) on the songs on which the fault was found
     l=(0 0.3 0.5 0.8 1.0); export SPIN=${l[$(($1 - 81))]} LEG=0.877; o=${GITHUB_WORKSPACE:-/tmp}/out; cargo build --release --example spin 2>&1 | tail -1; echo "== SPIN $SPIN"; for set in page practice app; do ./target/release/examples/spin $P/steps/b2.pi 168 4 $set | tee $o/spin-$set.txt; ./target/release/dancefeat3 $P/steps/b2.pi 42 4 $set 60 | tee $o/table-$set.txt; done ;;
  86) cargo build --release --example spinpush --bin same3 2>&1 | tail -1; ./target/release/examples/spinpush 4000 4 | tee ${GITHUB_WORKSPACE:-/tmp}/out/spinpush.txt ;; # the step reflex after a push: does the standing foot spin there too
esac
