# Geckopeach tuning harness

Searches Geckopeach's engine knobs (the exported `*_KNOBS` tables, listed by
`node geckopeach/tools/render-batch.mjs --list`) for intelligibility: the score of a knob set is a weighted mean word
error rate over automatic listeners (judges) x degradations (augment chains) x sentences x voices. No AI is in
the loop and no gradient is used: black-box search (evolution strategy, CMA-ES, random, coordinate). It runs the
same way on one laptop, on N machines, in Docker, on AWS and as GitHub Actions matrix shards.
Method, results and the faults already found: the geckopeach skill, "Tuning"
(`geckopeach/skills/geckopeach/SKILL.md`).

## Quick start (one machine)

    pip install --break-system-packages -r geckopeach/harness/requirements.txt    # and node >= 20
    python3 -m geckopeach.harness run geckopeach/harness/examples/demo.yaml          # from the repository root
    python3 -m geckopeach.harness report geckopeach/harness/examples/demo.yaml [--final]

`run` is resumable: stop it at any time and start it again; finished jobs are not repeated. The run directory is
`geckopeach/harness/runs/<name>` (git-ignored) unless `--run-dir` names another.

## Experiment file

YAML or JSON. Every key, with its default, is `DEFAULTS` in `harness/config.py`; the demo is
`harness/examples/demo.yaml`.

| key | meaning |
|---|---|
| `voices` | voices to render (`man`, `woman`, `boy`, `girl`); the score averages over them, knobs are shared |
| `knobs.include` / `exclude` | names or prefixes: `CONS_KNOBS`, `VOICE_KNOBS.vowelDur`, `fricGain` |
| `knobs.ranges` | per-knob `[lo, hi]` overrides of the engine's `*_KNOB_RANGES` |
| `knobs.init` | start point, a knobs JSON (for example `geckopeach/data/knobs-man.json`) |
| `sentences` | `train`, `heldout`, `final`: set names (`train`, `heldout`, `heldout2`; `harness/sentences.py`) or lists; `batch`: train sentences per generation |
| `judges` | judge name -> weight (`whisper-base.en`, `whisper-small.en`, `w2v2-ctc`, `zipformer`) |
| `augments` | chain -> weight (`clean`, `reverb:0.6+pink:15`, `stretch:1.1`, `pitch:+0.5`, `phone`) |
| `score.wer_cap` | cap on one item's WER (Whisper repetition loops give 2 and more) |
| `search` | `method` (`es`, `cma`, `random`, `coord`), `generations`, `group`, `sigma`, `lr`, `sigma_decay`, `sigma_min`, `step` |
| `heldout` | `every`: gate every N generations (and after the last); `min_gain`: adopt the mean only if its heldout score is lower than the adopted knobs' by more than this |
| `safety` | `mode` (`reject`, `penalty`, `off`), `checks` (check.mjs `--only` list), `crest_limit`, `margin`, `penalty` |
| `workers` | `render` (node processes), `judge` (judge processes), `threads` (per judge process) |
| `cache_dir`, `seed` | render cache (shared by runs; keyed by engine) and the base seed |

## What one generation does

1. **plan** (`gens/gNNNN/plan.json`): the optimiser proposes candidates (the current mean is always candidate
   `mu`). Every candidate goes through `node geckopeach/tools/check.mjs --knobs ... --only stability --json`
   FIRST. In `reject` mode a candidate whose crest (peak over vowel RMS, any voice) is over
   `crest_limit - margin`, or that fails a selected check, is never rendered or judged and ranks worst
   (hard constraint). This is because the first tuner run hacked its reward: louder noise sources helped Whisper
   until check.mjs failed. A minibatch of train sentences is drawn; every candidate gets the same sentences and
   the same augment noise (common random numbers). On gate generations the plan adds the heldout set for `mu`
   and for the adopted knobs.
2. **work**: jobs are pure functions of (candidate, voice, sentence, augment, augment seed, judge); each has a key
   (hash of those and the engine id). Renders go to the cache (`render.py`: long-lived `render-batch.mjs` workers,
   key = hash of knobs, text, voice, engine source files). Judging runs in a process pool; each process keeps the
   models it loaded.
3. **merge**: needs every job's result; updates the optimiser (`state.json`), applies the heldout gate (the mean
   becomes the adopted knobs only if it beats them on heldout), appends `results.jsonl` and `log.jsonl`.

## Many machines

The plan is written once; any number of workers each take a contiguous slice of its job list (contiguous so a
slice shares renders), write `gens/gNNNN/shard-I-of-N.jsonl`, and one process merges:

    python3 -m geckopeach.harness plan  CFG --run-dir RUN
    python3 -m geckopeach.harness run   RUN --shard 0/4      # on machine 0 ... 3, in parallel
    python3 -m geckopeach.harness merge RUN                  # when all shard files are in RUN/gens/gNNNN/
    # repeat for the next generation

Machines need the run directory (copy, rsync, `aws s3 sync`, or a shared file system); only the shard files have
to come back. A sharded generation gives the same transcripts as a single process (checked: 16 of 16 jobs
identical, 3 shards against 1).

## Docker

    DOCKER_BUILDKIT=1 docker build -f geckopeach/harness/Dockerfile -t geckopeach-harness \
        --build-arg MODELS="whisper-base.en" .
    docker run --rm -v $PWD/runs:/repo/geckopeach/harness/runs -v gp-cache:/cache geckopeach-harness \
        run geckopeach/harness/examples/demo.yaml

The image has node 22, python 3, ffmpeg and espeak-ng and only `geckopeach/` from the repository
(`Dockerfile.dockerignore`). Models named in `MODELS` are fetched at build time into `/cache/hf`; others are
fetched on first use (keep `/cache` on a named volume: a bind mount there hides the baked models). Not yet built in
this container (no Docker daemon here).

## AWS

- One big machine: an EC2 spot instance (compute optimised, for example c7i.4xlarge) with the image, simple
  mode, the run directory on EBS. A spot interruption costs at most the generation in progress: `run` resumes.
  Set `workers.judge` x `workers.threads` to the core count (measure with `bench-split`).
- Many machines: AWS Batch with the image. Per generation: one job `plan`, an array job of size N with
  `run RUN --shard $AWS_BATCH_JOB_ARRAY_INDEX/N`, one job `merge` that depends on the array job. Keep the run
  directory on EFS, or `aws s3 sync` it down at the start of each job and the shard file up at the end. A small
  driver (a Step Functions loop, or a shell loop with `aws batch submit-job --depends-on`) repeats it per
  generation. Spot compute environments are fine: a failed array child is retried and only redoes its slice.

## GitHub Actions

Template: `harness/ci/geckopeach-tune.yml.template` (workflow_dispatch; jobs plan, shard matrix, merge; the run
directory travels as the artifact `gp-run`). It is NOT in `.github/workflows`: the repository's GitHub App has no
`workflows` permission (as with `e2e-tests.yml.template`, see `WORKFLOW-SETUP.md`). A person installs it:

    cp geckopeach/harness/ci/geckopeach-tune.yml.template .github/workflows/geckopeach-tune.yml
    git add .github/workflows/geckopeach-tune.yml && git commit -m "CI: geckopeach tuning" && git push

One dispatch is one generation. Loop:

    id=; for g in $(seq 1 20); do
      gh workflow run geckopeach-tune.yml -f config=geckopeach/harness/examples/demo.yaml -f shards=4 -f resume_run_id=$id
      sleep 10; id=$(gh run list -w geckopeach-tune.yml -L 1 --json databaseId -q '.[0].databaseId'); gh run watch $id
    done

## Judges and augmentations

The harness calls `harness/judges.py` (`get(name).transcribe(audio16k) -> str`), `harness/augment.py`
(`apply(chain, audio16k, rng) -> audio16k`) and `harness/text.py` (`wer(ref, hyp)`). While a module is missing,
`harness/backends.py` uses the stand-in `harness/_stub_<name>.py` and `run` prints which are stubs. The stub judge
has faster-whisper only (`whisper-<model>`); the stub `stretch` and `pitch` resample, so each also moves the other.

## Report and adopting knobs

    python3 -m geckopeach.harness report RUN [--final] [--no-write] [--force]

Prints the generation log, a WER table per judge x augment for the start knobs and the adopted knobs (heldout set;
with `--final` also the final set, `heldout2`, scored now) with the paired difference and its standard error over
sentences, and the knobs that moved. Then it runs check.mjs (stability and words) with the adopted knobs and, only
if that passes, writes `geckopeach/data/knobs-<voice>-<run>.json`. Listen before making them defaults in `src/`.

## Measuring the judge split

    python3 -m geckopeach.harness bench-split CFG --splits 1x4,2x2,4x1

2026-12-15, this container, 4 cores shared with other sessions (load average about 20), whisper-base.en and
-tiny.en, 24 jobs: 4 workers x 1 thread 2.40 s per job; 1 x 4 3.69 s; 2 x 2 25.8 s (a load spike from other jobs:
repeat it before trusting it). The demo uses 4 x 1. On an idle machine measure again.

## Demo run (2026-12-15)

`examples/demo.yaml`: ES, all 43 knobs, start `data/knobs-man.json`, group 4 (+ the mean), 6 train sentences,
judges whisper-base.en (weight 1) and whisper-tiny.en (0.5), augments clean, reverb:0.6+pink:15, stretch:1.1
(0.5), heldout gate every generation; stub judges and augments. Same shared machine (load about 20), nice 10:

| step | gen 0 | gen 1 | final gate |
|---|---|---|---|
| plan (safety check of 5 candidates, 2 at a time) | 83 s | 80 s | 11 s |
| candidates rejected by the safety gate | 2 of 4 (crest up to 20.3 dB) | 0 | the final mean (rejected) |
| render (new WAVs) | 12 s (28) | 12 s (68) | 0 |
| judge | 168 jobs, 352 s (2.09 s per job) | 240 jobs, 362 s (1.51 s) | cached |
| whole generation | 447 s | 454 s | 11 s |

Total 15 min 15 s. Nothing was adopted: the mean after generation 1 scored 0.734 on heldout against 0.701 for
the start, and the final mean failed the safety gate. Two generations are a plumbing test, not a result.

## Files

`config.py` experiment files, knob resolution · `sentences.py` Harvard sets (also used by `tools/tune.py`) ·
`render.py` render workers and cache · `evaluate.py` jobs, judge pool, aggregation · `safety.py` check.mjs gate ·
`search.py` optimisers · `runner.py` plan, work, merge, state · `report.py` · `__main__.py` command line ·
`backends.py`, `_stub_*.py` · `Dockerfile` · `ci/geckopeach-tune.yml.template`. Engine side (in `tools/`):
`knobs.mjs` (knob tables, used by render-batch.mjs and check.mjs), `check.mjs --knobs/--only/--json`.
