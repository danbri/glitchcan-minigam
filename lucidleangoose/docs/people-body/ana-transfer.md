# Ana • anatomical skill transfer

**Current controller.** Holosuite runs the [120-cell muscle CTRNN](ana-clock.md#controller-pseudocode) by default and exclusively. The [joint controller](ana-control-postmortem.md) was deleted. Current practice uses one shared six-body PPO learner. Earlier training commands and results below are historical. See [current owner decisions](../../skills/ana-holosuite/SKILL.md).

**29 December · Training stopped.** Work directly on `master`. Use [Holosuite](holosuite.md) for the current room and body checks. Read [which fields define the model and how the cages are generated](ana-fields.md). Read [the current WebGPU actor and momentum tests](ana-momentum.md) first. Earlier training and preview instructions below are historical.

**Start with the [Opus handover](ana-opus-handover.md).** The owner has paused apple tasks and training. The hand and wrist remain unresolved. The notes below are historical.

[Shared motor controller, visual reactions and paired fruit tests](ana-controller.md) · 28 December 2026

[Stretch curriculum, progressive gusts and paired trials](ana-stretches.md) · 28 December 2026

[Bin lift and opposition training, 24-case comparison](ana-lift.md) · 28 December 2026

[Independent finger PPO, human movement references and fresh-start tests](ana-finger-policy.md) · 28 December 2026

[Bin hand pressure, PPO comparisons and replay seeds](ana-grip-ppo.md) · 28 December 2026

## Current playable body · 28 December

All Ana tasks use the 49-link solver and both tendon-driven hands. This supersedes all reduced-model links and scores below. The 84-path experiments require the older 17-link solver and remain available for offline comparisons only. Old solver parameters cannot switch the playable body back. The walk flag selects sports controls.

Build the single live body module with `bash scripts/build-ana-controller.sh` from lucidleangoose. This includes the Hands bench and both fruit tasks. Build the app with `SHIPPED=1 npm run build`. For an isolated preview use `scripts/ana-preview/index.html` and a fresh build directory named `studio`. Never merge old hashed assets or inject policy overrides into a build.

The current Bin policy lifted once in four 300-step trials. It lost the grip. Orchard had zero grasps across five 270-step trials per candidate with orchard-policy, h03 and h10. Keep these as reach and handling trials while retraining for full hand dynamics. Running still falls. Boxing uses bilateral tendon feedback from the Hands fist controller until a tumble. No portrait, pose correction or wrist clamp is applied.

See [hand audit](ana-hand-audit.md) for the rendering check and limitations.

## Archived 17-link training notes

The old studies used `#ana?do=bin&solver=paths`, `#ana?do=pick&solver=paths` or `#ana?do=dance&solver=paths`. These use CPU WASM. Balance retains the WebGPU comparison. The existing network requests effort through virtual opposing pairs. The allocator activates muscles with bounded rates. Only tension along the 84 paths contributes voluntary moments to the solve. Guides and moment arms remain provisional. Keep the shared fields, tissue and appearance changes independent.

## Starting checkpoints, 27 December

Direct transfer gave five falls in six dance cases and no successful lifts. PPO resumed from dance-policy, orchard-policy and the ana-state critic/policy for Bin, followed by output group tuning on cases 1–3. These six-case comparisons include tuning cases.

| Test | Original pairs | Paths |
|---|---:|---:|
| Dance upright 12 s | 6/6 | 6/6 |
| Dance family 1 upright | 6/6 | 5/6 |
| Orchard win | 6/6 | 1/6 |
| Orchard noise 283 win | 5/6 | 0/6 |
| Bin win | 5/6 | 0/6 |

Bin managed six grip ticks on seed 3. Check finger guides, closure and retention during lift. Standing alone is insufficient. Compare wrist travel, beat response and RMS wrist jerk (third difference at 30 Hz in m/s³, sensitive to impacts and episode length). Compare matching intervals before judging fluidity.

## Resume and evaluate from lucidleangoose

Use Rust 1.90 with wasm32-unknown-unknown, Node and the project dependencies. On the training machine run

```sh
export PATH=/tmp/cargo/bin:$PATH CARGO_HOME=/tmp/cargo RUSTUP_HOME=/tmp/rust
bash scripts/ana-night.sh /workspace/ana-night 1798447860
```

The lock prevents duplicate runs. Stop by 08:51 UTC on 28 December. The script resumes each local .paths.pi and .paths.vf pair or seeds from the app policy with a fresh critic. New training penalizes activation changes and spikes in angular jerk. The local directory contains live files. Copy between saves and keep the matching critic and gains when promoting a candidate.

```sh
cargo test --locked --manifest-path rummage/Cargo.toml --features paths --lib paths::tests
sh scripts/build-ana-paths.sh
node scripts/ana-transfer.mjs
FAMILY=1 node scripts/ana-transfer.mjs dance
NOISE=283 node scripts/ana-transfer.mjs pick
POLICY=/workspace/ana-night/bin.paths.pi node scripts/ana-transfer.mjs bin
node --test tests/ana-{anatomy,paths,paths-gpu}.test.js tests/muscle-body.test.js
npm run build
```

POLICY uses transfer.js gains unless INIT supplies a JSON array. Vary rim, junk, family and noise. Check rendered motion before promoting. Retain previous weights on regressions. Fetch before saving to the WIP branch. No release.

## Retired static atlas

The old atlas address now opens the live anatomy layers.

## Walking and balance

Use `#ana?do=push&solver=walk` in the studio. **Stop walking** withdraws the request. The reflex must complete the last step and regain balance. **Walk** starts a fresh 30-second request. In Settings, enable **Walk beyond 30 seconds** to test continuous gait. **Push** defaults to 8 N·s in this mode. The existing JS audit and WebGPU comparisons keep their own routes.

The anatomical Rust/WASM solver uses the original voluntary step and capture-point reflexes. Cross-entropy search trains a 17-parameter feedback policy on episodic return with alternating lead legs, then a second search evaluates perturbations in the browser WASM. The policy requests timing, foot placement, pressure targets and reflex gains. It cannot write poses, velocities, contact impulses or joint torques. All voluntary effort goes through recruitment and the 84 path tensions. The existing rendering and geometry stay shared.

The saved policy is the candidate scoring 4.32487 in the second search. A later candidate scoring 6.18139 survived the short strength variations but fell at 21.3 s on the longer unperturbed walk. Keep the longer test as a selection gate.

* At nominal strength the saved policy made 38 alternating landings and progressed 2.20 m in the 30 s request followed by 15 s of balance. It remained upright. Peak lateral displacement was 9.2 cm. Integrated load-weighted horizontal contact speed was 0.224 m. This is a slow short-step gait with measurable slip.
* Progress uses the least advanced of pelvis and ankles relative to the starting ankle. Count a landing only after unloading below 10 N, lifting the ankle past 95 mm above the floor, advancing over 50 mm, loading above 40 N and alternating sides. Sample at 60 Hz, solve at 240 Hz.
* Continuous walking fell after 46.1 s. A 1% strength increase or a sideways push can still spoil a walk. From standing, four cardinal 8 N·s pushes passed, three of four at 15 N·s passed and all four at 30 N·s failed. These are deterministic checks on one body. Robustness and natural speed remain open.

From lucidleangoose with the toolchain above, use a fresh log for each run. Keep training outputs outside the checkout. Promotion is manual after checking long walks, deliberate stops, perturbations and slip.

```sh
sh scripts/build-ana-paths.sh
cargo build --locked --release --manifest-path rummage/Cargo.toml --features paths --bin walk3
POLICY="$(cat src/engine/ana/walk.json)" rummage/target/release/walk3 90 > /tmp/stride.log
node scripts/ana-walk-train.mjs /tmp/stride.log 120 > /tmp/webwalk.log
POLICY="$(tail -1 /tmp/webwalk.log | cut -d' ' -f2-)" node scripts/ana-walk.mjs
node --test tests/ana-walk.test.js
```

## Run, shadowboxing and falls

Select a **Drill** in Walk, or use `#ana?do=push&solver=walk&drill=run`, `drill=box` or `drill=fall`. Changing drills starts a fresh episode in the normal standing pose. Use **Slow** for inspection. The fall trial applies a 45 N·s external chest impulse 0.6 seconds after reset. In Settings, change **Fall direction** or toggle **Early bracing in sports drills** to restart and compare. The ordinary Push button is a separate disturbance.

The policies in `src/engine/ana/sports.json` were selected by episodic search in the feature-built browser solver. The run uses periodic muscle requests with trunk tilt, speed and support feedback. The second set of gains starts at 1.925 s, then the standing balance reflex takes over at 2.8875 s. Changing gains never sets position, velocity or contact impulses. The drill controller only supplies requests to Sim::step. The existing path allocator, joint limits, collisions and SDF renderer are shared.

* The short run had eight alternating load transitions and two flight intervals of at least 25 ms (both feet together below 1 N at every solver tick). The longest was 58 ms. At 15 seconds Ana was standing about a metre ahead. Load-weighted slip was 0.19 m. This is a short, slow run with substantial slip. Continuous running and robustness to different strengths remain open.
* Shadowboxing alternates shoulder and elbow requests with torso twist and lateral movement. Measured reach uses the right wrist and an estimated left wrist at the end of the forearm. The 17-link body has no separate left hand. There is no opponent or strike contact model.
* Early bracing changes the trigger and protective muscle requests. On four additional diagonal pushes (±32 N·s on each axis, four seconds each), mean peak head force fell from 3.80 to 2.20 kN, while mean peak summed ground force on all non-foot links including the head rose from 12.74 to 13.03 kN. The UI displays both maxima. These are solver contact estimates. They cannot establish injury risk or safe human technique. Keep testing load transfer to arms, trunk and hips.

From lucidleangoose, rebuild with `sh scripts/build-ana-paths.sh`. Use `node --test tests/ana-{sports,walk}.test.js`, then `npm run build` and `CHROMIUM=/usr/bin/chromium node scripts/ana-sports-browser.mjs` to check the production controllers across display rates.

For another policy search, use `node scripts/ana-sports.mjs run 70 > /tmp/run-search.log` (also box and fall). `node scripts/ana-brake.mjs 0 /tmp/run-search.log 350` optimizes braking from a chosen zero-based log row. `node scripts/ana-brace.mjs` refines bracing over eight pushes. The extra overnight worker uses one lower-priority process and saves candidate groups separately. Do not promote a short-trial score without longer stops, perturbations, separate head and body comparisons and rendered checks. Resume before the deadline with

```sh
flock -n /workspace/ana-night/sports.lock nice -n 4 node scripts/ana-sports-night.mjs /workspace/ana-night/sports.json 1798447860 >>/workspace/ana-night/sports.log 2>&1
```

## First overnight review · 27 December 23:50 UTC

The app policies and gains at 5103926c remain the best retained set. All trainers were live. Frozen copies of policy and critic in `/workspace/ana-night/h01` correspond to Bin iteration 595 (3,655,680 steps), Pick 325 (1,996,800) and Dance 475 (2,918,400). No change to the renderer, anatomy or controller defaults.

Six 12-second episodes per cell, each starting from rest. The fresh set offsets scene seeds by 905 and uses a 0.71 m rim with two junk objects, Orchard noise 709, or dance family 1. These are additional comparison cases, separate from the first three tuning seeds. Each cell shows app → frozen policy. Travel and jerk use the same first 90 frames for all six cases, including later falls. Jerk is the mean of per-trial wrist RMS values in m/s³.

| Task | Set | Wins | Falls | Longest grip, ticks | Wrist travel, m | Jerk |
|---|---|---|---|---|---|---|
| Bin | familiar | 0 → 0 | 0 → 0 | 6 → 0 | 1.45 → 1.38 | 440 → 447 |
| Bin | fresh | 0 → 0 | 0 → 0 | 0 → 9 | 1.46 → 1.55 | 458 → 493 |
| Pick | familiar | 1 → 1 | 0 → 0 | 332 → 334 | 1.35 → 1.36 | 123 → 121 |
| Pick | fresh | 1 → 0 | 0 → 0 | 16 → 6 | 1.50 → 1.44 | 150 → 129 |
| Dance | familiar | — | 0 → 3 | — | 1.82 → 1.52 | 134 → 98 |
| Dance | fresh | — | 2 → 1 | — | 1.47 → 1.33 | 106 → 68 |

Both Orchard policies kept their familiar win continuously gripped for two seconds after success, on different apples. The app lost its fresh win within two seconds. Bin never lifted successfully. Dance improved fresh survival but lost movement and familiar stability. Adjusting the candidate leg gain from 0.5 to 0.4 or 0.6 caused five or six familiar falls. A 28-round search on elbow through thumb gains failed to improve held wins for either grasping task. These checks covered 120 episodes in total including the gain variants.

A bounded follow-up search uses all six familiar cases and rewards two seconds of continuous grip after winning. It runs separately from PPO on the app and frozen Bin and Orchard policies. For the next check inspect `h01/*.retention` (last field on the best line is the INIT array). Re-test on new seeds before considering any change. Never install a gain array without its corresponding policy.

To repeat a paired comparison, copy the three matching .paths.pi/.paths.vf pairs between saves into a new directory and set DIR to it. Use a new FRESH offset each hour. The summary gives wins, retained wins, trials with grip, maximum consecutive grip ticks, falls, and count with three seconds of data. The last four fields give mean wrist travel and jerk over three seconds and over completed 12-second trials. The latter exclude falls.

```sh
FRESH=1905 bash scripts/ana-review.sh "$DIR"
node scripts/ana-review.mjs "$DIR"
```

### Hour two · 2026-12-28 00:49 UTC

Saved the Orchard PPO candidate and critic as `rummage/checkpoints/orchard-paths-h02.{pi,vf}` with the default pick gains from ca921cb9, [1.138,0.985,1.179,0.763,1.024,0.404,0.746,0.863,1.151,1.192]. Leave the app unchanged. This candidate held a win in each unseen block, but the sample is small and familiar wrist travel over 12 seconds fell from 2.89 to 2.27 m.

144 standing starts, six per cell and variant. Fresh used FRESH=1905 with the standard review settings. Extra Orchard used OFFSET=2905 NOISE=1847. Each row compares the app to the frozen hour-two policy with identical gains. Grip duration is the longest streak at 30 Hz. Travel and RMS jerk cover the first three seconds, available for every case.

| Task | Scenes | Held wins | Falls | Grip ticks | Travel (m) | Jerk (m/s³) |
|---|---|---|---|---|---|---|
| Pick | familiar | 1 → 1 | 0 → 0 | 332 → 275 | 1.35 → 1.43 | 123 → 130 |
| Pick | fresh | 0 → 1 | 0 → 0 | 7 → 267 | 1.47 → 1.45 | 135 → 143 |
| Pick | extra | 0 → 1 | 0 → 0 | 9 → 316 | 1.47 → 1.55 | 163 → 134 |
| Bin | familiar | 0 → 0 | 0 → 0 | 6 → 0 | 1.45 → 1.62 | 440 → 518 |
| Bin | fresh | 0 → 0 | 0 → 0 | 0 → 0 | 1.62 → 1.76 | 459 → 472 |
| Dance | familiar | — | 0 → 0 | — | 1.82 → 1.08 | 134 → 68 |
| Dance | fresh | — | 3 → 0 | — | 1.93 → 1.14 | 130 → 59 |

The two hour-one gain searches each retained 2/6 familiar and 1/12 unseen Orchard wins with their respective policies. All Orchard wins survived the two-second hold. Neither tuned Bin lifted the core. The best tuned Bin grip lasted 18 ticks on a familiar case. No falls in these additional variants.

The next bounded search (`bash scripts/ana-mixed.sh "$DIR"`) keeps the PPO processes running independently. It adds three practice scenes at offset 405, allows Bin to explore shoulder and spine gains, and scores Dance on survival, early and full travel, and jerk per metre with leg gain fixed. Inspect the last field of each h02/*.mixed best line and replay with its matching frozen policy. Use a new review offset such as 3905 and compare against both the app and saved Orchard candidate. These gains only scale muscle excitation.

### Hour three · 2026-12-28 01:44 UTC

198 standing starts. [Full comparison](rummage/checkpoints/ana-h03-results.txt) uses six cases per row. Familiar uses defaults, fresh uses FRESH=3905 and extra uses OFFSET=4905 NOISE=2931. Trial is the frozen hour-three actor, prior the saved hour-two Orchard actor, mixed the hour-two actors with their gain searches. Mean and best are the trainer's moving average and exam-selected actor. Each uses default gains except mixed. All app settings remain unchanged.

* Orchard held wins on the 12 unseen cases were app 2, prior 4, trial 5, mean 1 and best 2. Trial held 1/6 familiar, matching the app. No falls. Across unseen cases mean three-second wrist travel was 1.41 m vs 1.44 m in the app, RMS jerk 122 vs 148 m/s³. Full travel was 2.55 vs 2.72 m. Keep testing for lost extent. Saved `rummage/checkpoints/orchard-paths-h03.{pi,vf}` with the same gains as h02. The saved actor reproduced the 3905 results byte for byte.
* Dance fell 4/12 times in the app and 0/12 in both trial and mixed. Trial averaged just 4.40 m travel in 12 seconds. Mixed recovered to 6.75 m. Familiar mixed travel was still 22% below the app (6.99 vs 8.94 m), with jerk 107 vs 149 m/s³. Keep `dance-paths-h02-mixed.pi` with its matching JSON INIT array as a comparison only. Beat tracking remains unverified here.
* Bin had zero lifts across all 60 cases, with only one grip (six ticks, app). The latest PPO snapshot showed more motion without grasping. Use the app Bin actor for the next gain experiment.

Two of three familiar mixed Orchard wins dropped before two seconds. SUSTAIN=1 now gives the hold ten times the bonus of a win, allows a full 60 ticks after a late win, and adds a small capped Bin reward for time near the core. This training score has no effect on runtime forces or review criteria.

The separate h03 search uses SUSTAIN=1, TASKS='pick bin dance', BIN_POLICY=docs/studies/rummage/bin-paths.bin, SEED=6307 and ROUNDS=48 with scripts/ana-mixed.sh. Read the final field of each h03/*.mixed line with its corresponding actor (app for Bin, h03 for the other two). Compare on new offsets such as 5905 against h03 Orchard and h02 mixed Dance before changing defaults.

### Hour four · 2026-12-28 02:47 UTC

[210 rollouts](rummage/checkpoints/ana-h04-results.txt) including repeated diagnostics. Six per row. Trial uses h04 default gains, prior uses the h03 Orchard actor or h02 mixed Dance, mixed uses the h03 search with its corresponding actor as specified above. Fresh uses FRESH=5905, extra uses OFFSET=6905 NOISE=4133. Numbered rows repeat hour-three settings. No changes to app controllers.

* Orchard held wins on the 12 new scenes were app 1, prior 4, mixed 3 and trial 3. Prior had zero falls, 1.43 m mean early travel and 126 m/s³ mean early jerk vs 1.44 m and 151 m/s³ in the app. Full travel was 2.45 vs 2.76 m. Mixed held 4/6 familiar vs prior 1/6. Across the four unseen blocks 3905 through 6905, mixed held 6/24 vs prior 9/24 and app 3/24. Keep the h03 default actor as the reference. The matching experimental gains in orchard-paths-h03-mixed.json are for reproduction only.
* Dance trial and prior stayed upright in 12/12 cases vs app 10/12. Familiar wrist displacement relative to chest position (RMS around the episode mean) was 11.04 cm for trial, 15.20 cm for prior and 22.09 cm for app. Lower jerk came with reduced range. None registered foot steps in the familiar probe.
* Bin had no successful lifts. Familiar probes used the solver's standard hand GRIP offset transformed by the palm rotation. The app got closest at 5.10 cm mean minimum separation vs trial 15.11, ana-clean 15.85 and people-policy 21.24 cm with the same app gains. Only the app gripped, for six ticks. The new review columns average completed trials. Near ticks count frames within 12 cm and lift measures peak upward movement from the first sampled object height while gripping. Dashes indicate unavailable measurements.

The h04/*.refine search (scripts/ana-refine.sh, 52 rounds per task, 45 minute total cap) uses the app Bin actor with credit for gripped lift, h02 mixed Dance with a 22 cm range target, and h03 Orchard starting from its experimental gains. Probe the last gain array of each available file with those actors. Compare against h03 default Orchard and h02 mixed Dance with fresh offsets such as 7905. Keep the main PPO runs undisturbed.

### Hour five · 2026-12-28 03:45 UTC

[222 comparison rollouts](rummage/checkpoints/ana-h05-results.txt) in six-case groups. Trial is frozen h05 PPO, prior is the preview (h03 default Orchard and h02 mixed Dance), refine is the h04 search with the actors above. Fresh uses offset 7905, extra uses 8905 with noise 5119, family 2 and standard Bin settings. Numbered groups repeat previous Orchard blocks. No preview or app changes.

* Orchard held wins across the two unseen groups were trial 4, prior 3, refine 2 and app 0. Trial averaged 2.61 m wrist travel and 82 m/s³ jerk over 12 s vs app 2.66 m and 102 m/s³. No falls. Across all six blocks from 3905 to 8905 the preview still leads with 12/36 vs trial 10/36 and app 3/36. Refine stayed at the initial mixed gains.
* Dance refine stayed up in 18/18 cases as did prior and trial. The app fell in 7/12 unseen cases. On those unseen cases refine increased chest-relative wrist radius from prior 15.0 to 15.6 cm and travel from 6.33 to 6.64 m, with jerk increasing from 93 to 96 m/s³. Trial reached only 10.8 cm. Keep dance-paths-h02-refined.json paired with dance-paths-h02-mixed.pi for comparison. Beat response remains untested.
* Bin still had no successful lifts. Refine improved mean closest distance from 8.4 to 7.7 cm on unseen cases but lost the familiar six-tick grip. The next experiment uses seven existing touch channels to vary elbow through thumb excitation gains after contact. The target's true position is used only for scoring. Six neutral-gain replay records matched the frozen app probe byte for byte.

The bounded h05/bin.touch search uses the app Bin policy with TOUCH=1 RETAIN=1 SUSTAIN=1 MIXED=1 ROUNDS=125 WIDTH=0.48 SEED=8129. The last array specifies gains at full contact. Never apply it as a static gain array. For the next frozen DIR with the three .paths.pi files, copy h05/bin.touch into DIR and run

```sh
PREVIEW=1 TOUCH_FILE="$DIR/bin.touch" FRESH=9905 EXTRA=10905 EXTRA_NOISE=6121 bash scripts/ana-review.sh "$DIR"
node scripts/ana-review.mjs "$DIR"
```

### 28 Dec · Anatomy in the movement studio

The live person uses the same palm and phalanx matrices in the skin and bone passes. The reduced hand already includes the weighted shift in figure.js. Applying a second correction in layer-rig.js moved the anatomy away from the fingers. This is a rendering correction only. The reduced hand still shares flexion across digits.

The Fat and Muscles quick views use the animated head field and the skinned hands for illustrative outer tissue surfaces. There is no per-muscle dissection of the face or hand yet. Keep the anatomical wrist join shared with skin. The base garment is separate from those views and its colour is adjustable on realistic skin. Check the phone layout through Anatomy on the live Bin trial. The deployment retains the previous preview controllers. No solver or training parameters changed here.

### 28 Dec · Clothing controls supersede the earlier lock

The Skin and Design views clear all clothing. In the anatomy panel, Worn controls individual items. The public and development builds now honour the same choices in the panel, tools, links and undo. The shared layered shader uses illustration colours when the outer layers are open. No controller, physical parameters or body geometry changed.

### Hour nine · 2026-12-28 07:45 UTC

[216 rollouts](rummage/checkpoints/ana-h09-results.txt), six per row. Trial is frozen h09 PPO. App uses the WIP defaults. Prior is h03 Orchard or h02 mixed Dance from the preview. Refine is h02 mixed Dance with the h04 refined gains. Touch is the h05 experiment on the app Bin policy. Fresh uses offset 9905, extra uses 10905 and noise 6121. Numbered Orchard rows repeat the previous six comparison blocks with their original noise. No app or preview changes.

* Orchard retained 3/6 familiar and 5/12 new wins against prior 1/6 and 2/12. On new sets the trial had 2.68 m mean wrist travel and 80.8 m/s³ RMS jerk against prior 2.92 m and 104.3 m/s³. No falls. The six earlier blocks gave 15/36 vs prior 12/36, bringing the comparison to 20/48 vs 14/48. Saved orchard-paths-h09.pi, matching .vf and default .json gains. Check the reduced travel before promoting.
* Dance trial stayed up but reduced unseen wrist travel to 3.84 m from prior 6.43 m. Refine and prior also stayed up in all 18. Refine gave 6.72 m and 90.1 m/s³ vs prior 6.43 m and 87.7 m/s³ on the two new sets. Neither took a step. The app fell in 6/12 new trials. Kept the h02 mixed actor and its matching critic.
* Bin touch lifted the core 37 cm in familiar seed 3. Its longest grip lasted 35 ticks and it lost the core before the two-second retention check. It fell at tick 300 on seed 1. No unseen wins or grips. The PPO trial had no grips and missed by 20.5 cm on average on the unseen sets vs 6.9 cm for the app. Keep bin-h05-touch-experimental.json for diagnosis only. Apply it with TOUCH=1 to the app network, never as static gains.

New Dance columns give chest-relative wrist velocity amplitudes in cm/s, from 3–12 seconds, separately at half and full beat frequency. Excess sums the two amplitudes after subtracting the mean of adjacent frequencies (±20%) at each rate. This measures periodic movement. It cannot by itself establish that hearing caused it. On unseen sets refine scored 35.3 cm/s, prior 33.8 and trial 23.4. Only the judge reads b_truth. The bounded h09/dance.rhythm search starts from refined gains with FLUID=1 RHYTHM=.55 RANGE_GOAL=.22 WIDTH=.13 SEED=9137 ROUNDS=72.

The Bin h09/bin.full follow-up starts at the h05 touch gains with TOUCH=1 RETAIN=1 SUSTAIN=1 MIXED=1 FULL_CONTACT=1 WIDTH=.04 SEED=9139 ROUNDS=80. The prior search stopped a failed reach at 250 ticks, missing the fall. FULL_CONTACT scores all 360 ticks and returns −20 on a fall. Both gain searches stop by 08:36 UTC.

At 08:36 a bounded local job is set to run `bash scripts/ana-final-review.sh /workspace/ana-night /workspace/ana-night/h10`. Inspect /workspace/ana-night/final-review.log and h10/results before launching anything. This freezes actors, critics and gain logs, then evaluates 198 rollouts with offsets 11905 and 12905 (extra noise 7127). Saved = h09 Orchard, rhythm = h02 mixed actor plus last dance.rhythm gains, touch = app plus last bin.full feedback gains. Check falls, motion and successful retention before any promotion. Stop by 08:51 UTC.

### Wrist check · 28 December 08:30 UTC

The Orchard preview keeps h03 and changes how the arm unloads **between** apples. See [resting wrist](orchard-pick.md#resting-wrist-28-december-2026). The 12 s review runs the actor continuously, without that release phase. The two new review columns measure the first three seconds of action, including any early hold. They report the mean of per-trial maximum angles between the long axes of the right forearm and palm and the mean seconds above 45°. That threshold is descriptive. The measurements do not feed the actor. Previous records without angles print a dash.

Replayed the same h09 comparison sets (9905 with noise 709, 10905 with noise 6121). All 24 records matched their earlier results after excluding the two new measurements. Each policy saw the same 12 cases.

| Orchard actor | Retained | Falls | Mean peak | Worst peak | Time over 45° | Wrist travel in 3 s | RMS jerk in 3 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| h03 preview | 2/12 | 0 | 48.4° | 63.1° | 0.62 s | 1.49 m | 130.6 m/s³ |
| h09 | 5/12 | 0 | 43.4° | 55.4° | 0.43 s | 1.37 m | 114.2 m/s³ |

The h09 actor still peaked at 60° on the second familiar apple in the interactive replay. Check the next unseen sets and the reduction in travel before switching actors.

### Hour ten · 28 December, snapshot at 08:36 UTC

[198 rollouts](rummage/checkpoints/ana-h10-results.txt) with six cases per row. The last two blocks used offsets 11905 and 12905 and noise 709 and 7127. The test ran the frozen actors from h10 and compared them to the WIP defaults and the previous candidates. Changes to frame interpolation and hand display are downstream of these solver trials. No controller promotion.

* Orchard h10 held 4/12 on new cases, h09 held 3/12 and the h03 preview held 1/12. No falls. Mean wrist travel in 12 s was 2.50 m for h10 against 2.78 m for the preview, with RMS jerk 78.2 against 89.6 m/s³. During the first 3 s the mean time over 45° bend rose to 0.80 s from 0.51 s. The familiar set gave 2/6 retained against h09's 3/6. Keep the h10 actor, matching critic and gains for further testing. A contact win is insufficient to qualify a controller with longer sustained wrist bending.
* Dance rhythm uses the h02 mixed actor with dance-paths-h02-rhythm-h10.json. All 18 stayed up. In the 12 new cases travel rose from 6.45 to 6.78 m, periodic excess from 49.3 to 52.3 cm/s and jerk from 86.0 to 86.5 m/s³. No steps. Plain h10 PPO stayed upright but moved only 3.92 m. The app fell in 5/12 new cases. A beat response requires a separate causal test.
* Bin touch uses the app network, with bin-h10-touch-experimental.json only at full touch via TOUCH=1. It lifted 23 cm in familiar seed 3 but the grip lasted only 20 ticks. No wins or two-second retention in any Bin trial. On unseen sets the app got closer than touch or h10 PPO. Keep the existing controller.

### Body agreement · 28 December

See [joint and hand checks](orchard-pick.md#matching-the-rendered-body-to-the-solver) and the [contact comparison](ana-contact-envelope.svg).

Run `node scripts/ana-contact-envelope.mjs` for the distances or add `--svg` to regenerate the chart. It compares the default design from start-body.json via the shared CPU SDF evaluator to the external contact capsules of muscle-body/model.js at rest. For each selected capsule, sample along ±X through its centre, find the first exit from the capsule union and the corresponding skin crossing, then subtract distances along that same ray. Right arm samples use the arm field in isolation. Head, hands, feet, clothing, self-contact rules, softness under load and changes during motion are outside this measurement.

There are centimetre-scale discrepancies even when the joints agree. The largest of these 14 samples is 59 mm at the front of the right thigh. At the lower torso the front skin is 30.5 mm beyond the collision shape while the back skin lies 20.9 mm inside it. A single global radius change would worsen some regions. The preview retains the trained collision geometry. Future contact changes need paired force, balance, grip and fall checks across the Rust and WebGPU implementations.

### Historical preview process, superseded by Holosuite on master

Commit the tested sources on the WIP branch. Fetch master immediately before staging. From lucidleangoose run `bash scripts/ana-preview/stage.sh "$(git rev-parse FETCH_HEAD)" /path/to/new-worktree` after `git fetch origin master`. The script creates a detached worktree from that commit, runs the articulated and stretch tests, builds a fresh studio, and stages only the Ana index and studio. Inspect the staged diff and test the linked flow on a mobile viewport before committing there. Use a normal fast-forward push of that isolated commit to master. If master advances, start again at the new tip and check for concurrent preview edits. Keep the shared app, Moglob, and Pages workflow on master untouched. Verify the live build number, routes and solver after Pages deploys.

### 28 December · paced stretches and grip replay

The isolated master preview 96323da6 uses source c84ba4af. See [paced flow](ana-stretches.md#paced-flow--28-december) for the feedback inputs and measured speed response, and [grip replay](ana-lift.md#rehearsal-before-a-slip--28-december) for the paired PPO results. The two manual jobs ana-slip and ana-paced run from wip/ana-anatomical-paths. Both leave scores and checkpoints in ml/results. Keep the combined number of workers under or at 14 and check concurrent work. No change to the shared renderer or production grasp policies.
