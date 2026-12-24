#!/bin/bash
# One short stage of the orchard practice on CI (job orchard-stage). stage.sh <out folder> <minutes> <seed>. Edit STAGE for the next one.
# Short stages, because a running job cannot push: each stage ends with a table and a checkpoint on the branch ml/results. Record: ../docs/people-body/orchard-pick.md
set -eo pipefail; out="$1"; min="$2"; seed="$3"; export TREE=1 STEPS=1 SOFT=0; c=../docs/people-body/rummage/checkpoints; STAGE=practice10
# The acceptance numbers (docs/people-body/orchard-pick.md): start network and new network on the same apples. accept <start> <new>
accept() { export AFTER=0 INNER=1; { ./target/release/pairpick3 400 0,1,2 "$1.pi" "$2.pi"; for t in "elbow3 100" "lean3 40" "after3 200"; do echo; echo "## $t"; ./target/release/$t "$1.pi" "$2.pi"; done; } | tee "$out/accept.txt"; }
exam() { AFTER=0 INNER=1 ./target/release/exampick3 "$1.pi" 4 100 "$2" short | tee "$out/exam.txt"; }
case "$STAGE" in
  practice10) # On the body with firm feet (version 3). New: the next apple for the same body in 4 of 10 trials (ROW), apples 30 to 50 cm from the hand (NEARBY), three times the price for a stalk that breaks before the grip (SNAP). Seeds 1 to 3 as before, 4 to 6 the same with quieter practice (CALM). Tests: the mean of the walk and the last step. Limits: orchard-pick.md, "Rows of apples: practice 10".
    if (( seed > 3 )); then export CALM=0.6; fi
    export BODY=firm ROW=0.4 NEARBY=0.15 AGAIN=0.10 ANCHOR=0.5,0.5 PART=3 SNAP=9 LEAN=12 AFTER=1 WING=6 ROLL=1 WRIST=5 LEVEL=10 FAIR=1 KNOCK=2 STRIKE=2 STATE=1; ./target/release/train3 "$out/policy" "$min" "$(( (seed - 1) % 3 + 101 ))" 4 "$c/orchard-x3"; mv "$out/policy.mean" "$out/mean.pi"
    ./target/release/version3 "$c/orchard-x3.pi" /tmp/start.pi 3; ./target/release/version3 "$c/orchard-w2.pi" /tmp/page.pi 3; export AFTER=0 INNER=1; ./target/release/row3 40 30 4 /tmp/page.pi /tmp/start.pi "$out/mean.pi" "$out/policy.pi" | tee "$out/row.txt"
    exam "$out/mean" 7700000000; ./target/release/pairpick3 400 0,1,2 /tmp/start.pi "$out/policy.pi" | tee "$out/last.txt"; accept /tmp/start "$out/mean"
    for s in 0 1 2; do ./target/release/bend3 $s 400 /tmp/start.pi "$out/mean.pi" "$out/policy.pi"; echo; done | tee "$out/posture.txt" ;;
  lessons) # Side by side, on the body with soft ends: seeds 1-3 the teacher with its integral, 4-6 the teacher without memory of its force (LEVEL), 7-8 also half of her trials from a hand-over just before the reach or later.
    export BODY=soft WRIST=5 ROLL=1; if (( seed > 3 )); then export LEVEL=10; fi; if (( seed > 6 )); then export HANDOVER=0.5; fi
    INNER=1 ./target/release/lessons3 "$c/ana-clean" "$out/policy" "$min" 4 "$(( (seed - 1) % 3 + 1 ))" 1; export LEVEL=10; exam "$out/policy" 7800000000 ;;
  lessons3) # Labels whose phase follows the grip. Compare with seeds 5-6 of run 51292474820 (same start, same time, phase by the clock).
    export ROLL=1 WRIST=5 LEVEL=10; INNER=1 ./target/release/lessons3 "$c/orchard-lessons" "$out/policy" "$min" 4 "$((seed + 4))" 1; exam "$out/policy" 7700000000 ;;
  practice2) # Goes on from practice run 51292474820: seeds 1-2 from its seed 3, 3-4 from its seed 4, 5 from its seed 1. All costs in full, a deep press costs double.
    n=(3 3 4 4 1); export ROLL=1 WRIST=5 LEVEL=10 FAIR=1 KNOCK=2 STRIKE=2 STATE=1; ./target/release/train3 "$out/policy" "$min" "$((seed + 20))" 4 "$c/orchard-p${n[seed-1]}"; exam "$out/policy" 7700000000 ;;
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
