# Learned networks

| File | What it is |
|---|---|
| [`policy.bin`](../../../studies/rummage/policy.bin) | flat arm, final policy after 60 minutes of practice (51.6 million control steps) |
| `flat-60min.vf` | the value network of the same run; necessary to continue that practice, not to play it |
| `ana-local.pi`, `ana-local.vf`, `ana-local.log`, `ana-local.best` | Ana in 3D, body 1 (before the joint-limit change): 25 minutes of lessons, then practice on 3 threads in the work container. Last line of the log: 192.2 min it 1019 steps 25.04M ; practice wins 0.666 falls 0.001 grip 0.73 lift 0.302 (1770) reward 0.0441 belief error 79 mm ; from rest wins 0.63 falls 0.00 grip 0.73 ; lr 4.3e-5 kl 0.0125 std 0.25 simtime 59% |
| `ana-start.pi`, `ana-start.vf` | the start of the CI job `ana-more` (practice on body 2, wide ranges). At present: seed 1 of CI run 50979955253 (40 minutes of lessons, 230 minutes of practice on body 1; 89.4 % of 500 practice cases on body 2). The .vf is from the end of that run, the .pi from its best exam |
| `ana-teach-1.pi` | `ana-start` after 25 minutes of `teach3` (told script in high bins, her own network elsewhere). 400 practice cases with steps: Practice 83.2 % (before 87.8 %), Wide 66.8 % (before 57.8 %), no falls |
| `ana-teach-2.pi`, `ana-teach-2.vf` | `ana-start` after 30 minutes of `teach3` with the better told script and 80 minutes of `train3` on 3 threads, step reflex on. 400 practice cases: Practice 88.2 %, Wide 77.0 %, falls 0 % |
| `ana-lesson.pi`, `ana-lesson.vf`, `ana-lesson.log`, `ana-lesson.best` | Ana in 3D: copy of the script after 25 minutes of lessons, before practice. Last line of the log: 24.9 min it 330 steps 3.04M copy error 0.698 belief error 64 mm ; script drives 15/57 ; network drives 57/345 ; share of script 0.15 |

The step reflex and the balance reflex are not networks. Their tuned values are in `rummage/src/d3/step.rs` and `world.rs`.
- `ana-eyes.pi`, `ana-eyes.vf`: wide retina with attention and red pops, no old images. 25 minutes of lessons, then 245 minutes of practice from `ana-start` (run 51035863741, seed 2). Record: `docs/people-body/ana-eyes.md`.
- `ana-state.pi/.vf`: `ana-eyes` after 90 minutes of practice with the body state (run 51112248915, seed 3). Record: `../../state.md`.
- `people-inner.pi/.vf`: all twelve bodies, new eyes, late and noisy senses, hold after the win; CI run 51116279037 seed 2 (60 minutes from `ana-eyes`). Start of `wrist-try` and of the long run.
- `ana-hold.pi/.vf`: `people-inner` after 60 minutes with discomfort cost 0.02 and effort cost 0.5 (run 51139224939, seed 2). The wrist is straight in the hold; Ana wins 96.0 %. Start of the runs for Ana alone (`ana-long`).
- `ana-hold2.pi/.vf`: `people-inner` after 60 minutes with pay for holding that depends on the pose (run 51155616768, seed 2). Ana wins 99.0 %, with late senses 95.0 %; the wrist is still bent and the palm up in the hold.
- `ana-long1.pi/.vf`, `ana-long3.pi/.vf`: `ana-hold` after 75 minutes with a straight-line pay for a good pose in the hold, 15 bodies near Ana, body state on (run 51172368663, seeds 1 and 3). Ana wins 99.5 % and 98.8 %; wrist, trunk, neck and palm are normal in the hold. Logs of all four seeds: `../ana/ana-long/`.
- `ana-clean`: Ana, long stage 2, seed 4 (run 51191481744, KNOCK=3, from `ana-long3`, 314 minutes): 98.2 % wins, 97.3 % of them under 3 mm overlap on 600 practice cases.
- `orchard-y3.pi`, `orchard-final.pi`: practice 10, seed 3 (run 51513081405), the mean of the walk, body version 3. Inside all limits; the network of the final test. Record: `../../orchard-pick.md`, "Rows of apples: practice 10".
