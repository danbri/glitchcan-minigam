#!/bin/bash
# One short stage of the orchard practice on CI (job orchard-stage). stage.sh <out folder> <minutes> <seed>. Edit STAGE for the next one.
# Short stages, because a running job cannot push: each stage ends with a table and a checkpoint on the branch ml/results. Record: ../docs/people-body/orchard-pick.md
set -eo pipefail; out="$1"; min="$2"; seed="$3"; export TREE=1 STEPS=1 SOFT=0; c=../docs/people-body/rummage/checkpoints; STAGE=rise2
# The acceptance numbers (docs/people-body/orchard-pick.md): start network and new network on the same apples. accept <start> <new>
accept() { export AFTER=0 INNER=1; { ./target/release/pairpick3 400 0,1,2 "$1.pi" "$2.pi"; for t in "elbow3 100" "lean3 40" "after3 200"; do echo; echo "## $t"; ./target/release/$t "$1.pi" "$2.pi"; done; } | tee "$out/accept.txt"; }
exam() { AFTER=0 INNER=1 ./target/release/exampick3 "$1.pi" 4 100 "$2" short | tee "$out/exam.txt"; }
case "$STAGE" in
  rise2) # Getting up, long: goes on from seeds 6, 5 and 7 of body3 with the lift that they had (HELP), 1 trial in 10 with no lift, and the lift goes down when a third of the trials ends well.
    unset TREE STEPS SOFT; export LIMIT=0.99 LIFT=0.95 HELP=0,0.70,0.78,0.80,0.75; f=../docs/people-body/rummage/fall; from=(rise-a5 rise-a6 rise-a7)
    ./target/release/rise3 "$out/policy" "$min" "$((seed + 60))" 4 "$f/alarm.net" "$f/third2.pi" "$f/${from[$((seed % 3))]}" | tee "$out/log-rise.txt"; mv "$out/policy.mean.pi" "$out/mean.pi"; ./target/release/rise3 test "$f/alarm.net" "$f/third2.pi" "$out/mean.pi" 300 4 675000000 | tee "$out/exam.txt" ;;
  body3) # Seeds 1 to 4: falling, third practice: the same, and a price for an ankle that stays up (FEET), from seeds 2, 2, 3 and 3 of body2. Seeds 5 to 8: getting up, with start poses that are real poses.
    unset TREE STEPS SOFT; export LIMIT=0.99; f=../docs/people-body/rummage/fall
    if (( seed < 5 )); then from=(x second2 second2 second3 second3); export QUIET=1 SEAT=0.4 FEET=$([ $((seed % 2)) = 0 ] && echo 0.12 || echo 0.05); ./target/release/fall3 "$out/policy" "$min" "$((seed + 40))" 4 "$f/alarm.net" "$f/${from[$seed]}" | tee "$out/log-fall.txt"; mv "$out/policy.mean.pi" "$out/mean.pi"; ./target/release/fall3 rules "$f/alarm.net" "$out/mean.pi" 1500 4 665000000 | tee "$out/exam.txt"
    else export LIFT=0.95; ./target/release/rise3 "$out/policy" "$min" "$seed" 4 "$f/alarm.net" "$f/second2.pi" | tee "$out/log-rise.txt"; mv "$out/policy.mean.pi" "$out/mean.pi"; ./target/release/rise3 test "$f/alarm.net" "$f/second2.pi" "$out/mean.pi" 300 4 674000000 | tee "$out/exam.txt"; fi ;;
  body2) # Seeds 1 to 4: falling, second practice, small tries, the alarm at 0.99, a price for the hips from 3,000 N on; from seeds 8, 8, 1 and 2 of fall1. Seeds 5 to 8: getting up, from nothing, a lift of at most 0.8 (5, 6) or 0.95 (7, 8) of her weight that fades.
    unset TREE STEPS SOFT; export LIMIT=0.99; f=../docs/people-body/rummage/fall
    if (( seed < 5 )); then from=(x long8 long8 long1 long2); export QUIET=1 SEAT=$([ "$seed" = 2 ] && echo 0.6 || echo 0.3); ./target/release/fall3 "$out/policy" "$min" "$((seed + 20))" 4 "$f/alarm.net" "$f/${from[$seed]}" | tee "$out/log-fall.txt"; mv "$out/policy.mean.pi" "$out/mean.pi"; ./target/release/fall3 rules "$f/alarm.net" "$out/mean.pi" 1500 4 663000000 | tee "$out/exam.txt"
    else if (( seed > 6 )); then export LIFT=0.95; fi; ./target/release/rise3 "$out/policy" "$min" "$seed" 4 "$f/alarm.net" "$f/long8.pi" | tee "$out/log-rise.txt"; mv "$out/policy.mean.pi" "$out/mean.pi"; ./target/release/rise3 test "$f/alarm.net" "$f/long8.pi" "$out/mean.pi" 300 4 673000000 | tee "$out/exam.txt"; fi ;;
  rise1) # Getting up (docs/people-body/fall-well.md, "The skill of getting up"): from nothing, with a lift that fades. The falls come from the first practice of falling.
    unset TREE STEPS SOFT; f=../docs/people-body/rummage/fall; ./target/release/rise3 "$out/policy" "$min" "$seed" 4 "$f/alarm.net" "$f/first.pi" | tee "$out/log-rise.txt"; mv "$out/policy.mean.pi" "$out/mean.pi"
    ./target/release/rise3 test "$f/alarm.net" "$f/first.pi" "$out/mean.pi" 300 4 673000000 | tee "$out/exam.txt" ;;
  fall1) # Falling well (docs/people-body/fall-well.md, "The skill of falling"). Seeds 1 to 3 from nothing, 4 to 6 the same with twice the price for blows, 7 and 8 from the first practice with twice the price.
    unset TREE STEPS SOFT; f=../docs/people-body/rummage/fall; if (( seed > 3 )); then export PAIN=2; fi; start=(); if (( seed > 6 )); then start=("$f/first"); fi
    ./target/release/fall3 "$out/policy" "$min" "$seed" 4 "$f/alarm.net" "${start[@]}" | tee "$out/log-fall.txt"; mv "$out/policy.mean.pi" "$out/mean.pi"
    ./target/release/fall3 test "$f/alarm.net" "$out/mean.pi" 1500 4 662000000 | tee "$out/exam.txt" ;;
  practice10) # On the body with firm feet (version 3). New: the next apple for the same body in 4 of 10 trials (ROW), apples 30 to 50 cm from the hand (NEARBY), three times the price for a stalk that breaks before the grip (SNAP). Seeds 1 to 3: quieter practice (CALM) from seed 3 of practice 8. Seeds 4 to 6: the same without CALM. Seeds 7 and 8: CALM, from the network of the page. The candidate of a seed is the mean of its walk. Limits: orchard-pick.md, "Rows of apples: practice 10".
    if (( seed < 4 || seed > 6 )); then export CALM=0.6; fi; from=orchard-x3; if (( seed > 6 )); then from=orchard-w2; fi
    export BODY=firm ROW=0.4 NEARBY=0.15 AGAIN=0.10 ANCHOR=0.5,0.5 PART=3 SNAP=9 LEAN=12 AFTER=1 WING=6 ROLL=1 WRIST=5 LEVEL=10 FAIR=1 KNOCK=2 STRIKE=2 STATE=1; ./target/release/train3 "$out/policy" "$min" "$(( (seed - 1) % 3 + 101 ))" 4 "$c/$from"; mv "$out/policy.mean" "$out/mean.pi"
    ./target/release/version3 "$c/$from.pi" /tmp/start.pi 3; export AFTER=0 INNER=1; ./target/release/row3 40 30 4 /tmp/start.pi "$out/mean.pi" "$out/policy.pi" | tee "$out/row.txt"
    exam "$out/mean" 7700000000; ./target/release/pairpick3 400 0,1,2 /tmp/start.pi "$out/policy.pi" | tee "$out/last.txt"; accept /tmp/start "$out/mean"
    for s in 0 1 2; do ./target/release/bend3 $s 400 /tmp/start.pi "$out/mean.pi"; echo; done | tee "$out/posture.txt" ;;
  practice9) # Short, from seed 3 of practice8, which missed one limit by 0.3 cm. The same prices. More of what was only just inside: low apples (MIX), moments after a loss (AGAIN), and the places of the page that it missed (SPOTS). Seeds 1 and 2 the same, seed 3 with more of the first two and less of the third.
    if (( seed < 3 )); then export MIX=0.28,0.20,0.38,0.11 SPOTS=0.15 AGAIN=0.10; else export MIX=0.25,0.19,0.43,0.10 SPOTS=0.10 AGAIN=0.18; fi
    export ANCHOR=0.5,0.5 PART=3 SNAP=3 LEAN=12 AFTER=1 WING=6 ROLL=1 WRIST=5 LEVEL=10 FAIR=1 KNOCK=2 STRIKE=2 STATE=1; ./target/release/train3 "$out/policy" "$min" "$((seed + 90))" 4 "$c/orchard-x3"; exam "$out/policy" 7700000000; accept "$c/orchard-v5" "$out/policy"
    export AFTER=0 INNER=1; for s in 0 1 2; do ./target/release/bend3 $s 400 "$c/orchard-v5.pi" "$out/policy.pi"; echo; done | tee "$out/posture.txt" ;;
  practice8) # The third method (orchard-pick.md, "Advice in parts"): the anchor only for a low apple, the hold and the arm after a loss (PART). Starts: seeds 7, 6, 5 and 2 of practice7. Seeds 1 to 4 without a price for the back, 5 to 8 the same with it.
    i=$(( (seed - 1) % 4 )); n=(7 6 5 2); if (( seed > 4 )); then export STOOP=10; fi
    export ANCHOR=1,0.5 PART=3 SNAP=3 LEAN=12 AFTER=1 WING=6 ROLL=1 WRIST=5 LEVEL=10 FAIR=1 KNOCK=2 STRIKE=2 STATE=1; ./target/release/train3 "$out/policy" "$min" "$((i + 81))" 4 "$c/orchard-w${n[i]}"; exam "$out/policy" 7700000000; accept "$c/orchard-v5" "$out/policy"
    export AFTER=0 INNER=1; for s in 0 1 2; do ./target/release/bend3 $s 400 "$c/orchard-v5.pi" "$out/policy.pi"; echo; done | tee "$out/posture.txt" ;;
  practice7) # Posture, two methods side by side with the same starts, times, random numbers and cases. Seeds 1 to 4: an anchor to the posture of the teacher (ANCHOR). Seeds 5 to 8: a price for a round back (STOOP). Both: a price for a stalk that breaks before the grip (SNAP). Limits: orchard-pick.md, "Anchor or price".
    i=$(( (seed - 1) % 4 )); n=(5 5 2 4); if (( seed < 5 )); then a=(1,0.1 1,0.3 1,0.3 1,0.3); export ANCHOR=${a[i]}; else p=(4 10 10 10); export STOOP=${p[i]}; fi
    export SNAP=3 LEAN=12 AFTER=1 WING=6 ROLL=1 WRIST=5 LEVEL=10 FAIR=1 KNOCK=2 STRIKE=2 STATE=1; ./target/release/train3 "$out/policy" "$min" "$((i + 71))" 4 "$c/orchard-v${n[i]}"; exam "$out/policy" 7700000000; accept "$c/orchard-v5" "$out/policy"
    export AFTER=0 INNER=1; for s in 0 1 2; do ./target/release/bend3 $s 400 "$c/orchard-v5.pi" "$out/policy.pi"; echo; done | tee "$out/posture.txt" ;;
  check7) # No practice: the candidate orchard-v5 (seed 5 of practice6). Seed 1: which joints of trunk and neck come near a limit, against its start. Seed 2: false forces.
    export AFTER=0 INNER=1; case "$seed" in 1) ./target/release/limits3 100 "$c/orchard-u3.pi" "$c/orchard-v5.pi" ;; *) ./target/release/honestpick3 "$c/orchard-v5.pi" 4 300 ;; esac | tee "$out/exam.txt" ;;
  practice6) # The price for lean was too small in practice5. The same three starts with 5 times (seeds 1 to 3) and 12 times (4 to 6) the price, from 3 degrees on. Then the acceptance numbers.
    n=(1 3 4 1 3 4); p=(5 5 5 12 12 12); i=$((seed - 1)); export LEAN=${p[i]} AFTER=1 WING=6 ROLL=1 WRIST=5 LEVEL=10 FAIR=1 KNOCK=2 STRIKE=2 STATE=1; ./target/release/train3 "$out/policy" "$min" "$((seed + 60))" 4 "$c/orchard-u${n[i]}"; exam "$out/policy" 7700000000; accept "$c/orchard-u${n[i]}" "$out/policy" ;;
  practice5) # Short: from the chosen network of practice4 (checkpoints/orchard-r*), the trunk stays upright (LEAN). After a loss now 3 s, and a raised arm costs three times as much as in practice4.
    n=(1 3 4 5 1 5); export LEAN=1 AFTER=1 WING=6 ROLL=1 WRIST=5 LEVEL=10 FAIR=1 KNOCK=2 STRIKE=2 STATE=1; ./target/release/train3 "$out/policy" "$min" "$((seed + 50))" 4 "$c/orchard-r${n[seed-1]}"; exam "$out/policy" 7700000000 ;;
  practice4) # The last stage, from the best seeds of run 51307095512. New: 2 s of practice after a lost apple (AFTER), so that the arm goes down; the pay for holding falls when the elbow is out (WING).
    n=(4 5 1 4 5); export AFTER=1 WING=6 ROLL=1 WRIST=5 LEVEL=10 FAIR=1 KNOCK=2 STRIKE=2 STATE=1; ./target/release/train3 "$out/policy" "$min" "$((seed + 40))" 4 "$c/orchard-q${n[seed-1]}"; exam "$out/policy" 7700000000 ;;
  practice3) # Points after the lessons whose phase follows the grip (run 51306463369): each seed from its own lessons. The costs grow with her skill, as in the two best seeds of run 51292474820. AFTER: practice also shows the 2 s after a lost apple.
    export AFTER=1 ROLL=1 WRIST=5 LEVEL=10 FAIR=1 TEACH=0.3 KNOCK=1 STRIKE=2 GROW=1 NEAR=1 STATE=1 TEACHER="$c/orchard-g$seed"; ./target/release/train3 "$out/policy" "$min" "$((seed + 30))" 4 "$c/orchard-g$seed"; exam "$out/policy" 7700000000 ;;
  practice) # From the lessons of the teacher without memory of its force (run 51283683150, seed 4), on the body with soft ends (it is in the file). Seeds 1-4: practice with points. Seeds 5-6: longer lessons with the same labels.
    export ROLL=1 WRIST=5 LEVEL=10; if (( seed > 4 )); then INNER=1 ./target/release/lessons3 "$c/orchard-lessons" "$out/policy" "$min" 4 "$seed" 1; else
      export FAIR=1 TEACH=0.3 KNOCK=1 STRIKE=2 TEACHER="$c/orchard-lessons"; if (( seed % 2 )); then export GROW=1 NEAR=1; fi; STATE=1 ./target/release/train3 "$out/policy" "$min" "$seed" 4 "$c/orchard-lessons"; fi; exam "$out/policy" 7700000000 ;;
esac
