# Step search throughput on the Pixelbook

Protocol before running the combined benchmark. A single seed with 13
pairs took 166.4 s. Check whether the GPU can amortize command submission
over two independent seeds. Continue 121 from the published first checkpoint,
start 122 from the identical corrected file and use Claude's pair protocol.
No change to the search distribution, score, seed mapping, cue onset, trial
duration or updates. Keep every population, CMA state, score and best
candidate local to its own seed. Evaluate 24 to 26 independent policies
together, each on its own two bodies. No exchange of weights or fitness
between seeds. Fall counts include all failures.

Measure wall seconds per generation for both seeds together, including
the rollout, command and activation checks and scoring. After a warm-up,
proceed if the combined throughput is better than 150 s per seed generation.
Stop on any verification failure, a local STOP marker, 200 generations,
or the local time limit, whichever comes first. Save completed generations
and inspect the means independently before recommending them. No deployment
or live model change.

## Start-time change before the fresh runs

During the two-seed timing benchmark, Claude updated the practice start
to block 10 (f758cb3fc). Keep 121 and 122 as benchmarks with the earlier
block 5 onset. End the benchmark at the second completed update. Use
only new seeds 123 and 124 for the longitudinal search at block 10. The
judge starts at tick 240 too. The seed streams remain separate. Check
results of both starts before drawing conclusions about a candidate.
Keep the 150 s throughput condition and local deadline. A change in the
practice score alone never makes a new default.

Claude added stepWide and liftAdduct at cd85531b3 before the first
123/124 draw. Start those populations from the requested corrected
start-twin.json with the 22 search keys at that revision. The two
additional gains start at zero, following the published defaults.
Preserve the original 20 keys for 121/122. The zero-gain pathways
leave the old controls unchanged, checked by replay of generation zero.

## Benchmark result

Combined rollout and checks took 187.79 s with 25 pairs and 180.57 s
with 24. This gives **90.29 s per population generation** after warm-up.
One population still needs the full wall time to get to its next draw.
Of 48 candidate lanes across the two seeds, 31 fell in the first batch
and 26 in the second. Checkpoints [121](cma/step-121.json) and
[122](cma/step-122.json) include the 0.5 s pilot only. Seed 121 includes
one earlier single-population generation. The pilot ended at its
designated boundary. The new 1 s population runs are independent.

## Reproduction and verification

From lucidleangoose, use a new output directory, a localhost port and
maximum minutes. Open the printed address in the machine's hardware
Chrome. The optional fourth argument is a directory of both prior
checkpoint files. Without it the committed files are used if present.
A STOP file in the output directory stops after the current generation.
The 121/122 pilot is accessible by adding legacy after the prior directory.
Only the local output directory is written. To check the parameter draws,
bounds penalties, optimizer history and resulting mean policy, use

```sh
node scripts/ana-step-cohorts.mjs /tmp/new-steps 8165 426
node scripts/ana-step-checkpoint.mjs /tmp/new-steps/step-{123,124}.json
```

Each history entry's seconds field is elapsed time for the synchronized
batch, so do not sum both populations' times to estimate wall time.
The browser receives independent checked policies, two bodies per policy.
A copy of the recorder indexes the parameter buffer by dispatch pair.
Every tick checks the assigned policy against the recorded hidden state,
cue and measured local inputs. The active solver is unchanged. The host
keeps sensor and physical traces in memory only until the score is
computed. Each completed batch records per-lane maximum readout and
activation errors, scores and hashes. The normal search JSON is written
atomically for each seed. Replay verifies CMA updates from the recorded
costs. This does not re-simulate the GPU trajectories.

## Evaluation rule before inspecting the long search

Reserve final time to compare four means from each seed on the same
development panel. Use the latest mean, the highest-scoring recorded
centre (ties earliest), the highest-scoring recorded centre in the
second half, and the recorded centre with fewest falls then highest
credit (ties earliest). Deduplicate identical means. Include the
corrected start and the published wide start. Evaluate the six standard
conditions from [the comparison](twin-mechanism.md). Rank by trials
with both feet passing the 24-tick clearance screen without falling,
then number staying up, then total alternating qualifying events on
surviving trials. Also report low-load events, falls, timings and width.
These development results may guide a separate check on previously
unused bodies. No controller is promoted by these tests.

## Independent comparison rule before the panel

Break any remaining selection tie by earlier position in the panel,
seeds in numerical order, latest mean first within each seed. Compare
the top-ranked **searched** controller with both starting recipes on
12 previously unused bodies (quiet seeds 127601–127603, level 6,
lanes 1–4, excluding the repeated reference). Full cue from 1 s through
8 s. Report all falls and both definitions of a successful lift. The
step evaluator requires 0.1 s below 0.02 body weight with peak clearance
at least 5 mm, sampled every third tick. The stricter audit requires
24 consecutive ticks above 5 mm with opposite support and no third
contact. Report the evaluator results both including and excluding
falls. Keep the team's 970001–2 promotion conditions untouched. The
independent comparison cannot replace the standing or deployment gates.

For a completed search, use the same unchanging checkpoint directory
for both panels. Run these from lucidleangoose in order, opening each
localhost URL in desktop Chrome and waiting for completion. The second
server reads the first panel to select the top-ranked searched mean.

```sh
node scripts/ana-step-panel.mjs /tmp/ana-dev 8166 /tmp/new-steps
node scripts/ana-step-panel.mjs rank /tmp/ana-dev
node scripts/ana-step-panel.mjs /tmp/ana-independent 8167 /tmp/new-steps /tmp/ana-dev
node scripts/ana-step-panel.mjs rank /tmp/ana-independent
node scripts/ana-twin-summary.mjs /tmp/ana-independent
```
