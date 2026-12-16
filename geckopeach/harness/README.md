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
| `judges` | judge name -> weight (`whisper-base.en`, `whisper-small.en`, `w2v2-ctc`, `hubert`, `zipformer`, `parakeet`, `moonshine`; see Judges below) |
| `augments` | chain -> weight (`clean`, `reverb:0.6+pink:15`, `stretch:1.1`, `pitch:+0.5`, `phone`, `rain:10`, `opus:12`; see Augments below) |
| `score.wer_cap` | cap on one item's WER (Whisper repetition loops give 2 and more) |
| `search` | `method` (`es`, `cma`, `random`, `coord`), `generations`, `group`, `sigma`, `lr`, `sigma_decay`, `sigma_min`, `step` |
| `heldout` | `every`: gate every N generations (and after the last); `min_gain`: adopt the mean only if its heldout score is lower than the adopted knobs' by more than this |
| `safety` | `mode` (`reject`, `penalty`, `off`), `checks` (check.mjs `--only` list), `crest_limit`, `margin`, `penalty` |
| `naturalness` | MOS predictors as a guard or a second objective: `mode`, `judges`, `augment`, `max_drop`, `min_mos`, `weight` (see Naturalness judges) |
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

Three modules, usable without the runner (each file's header has the full API):

    from geckopeach.harness import judges, augment, text
    j = judges.get('parakeet-tdt')                          # loaded once per process; get(name, threads=N)
    y = augment.apply('reverb:0.6+pink:15', x, np.random.default_rng(1))   # x: float32, 16 kHz, mono
    text.wer(ref, j.transcribe(y))                          # normalised WER (edits / reference words)
    python3 -m geckopeach.harness.selftest [--libri 10 --harvard 20 --augs clean --speed]   # table below

`harness/backends.py` still falls back to `_stub_<name>.py` if a module fails to import as missing;
`run` prints `backends {'judges': 'real', ...}`. Checked 2026-12-15: `examples/judges-smoke.yaml` (judges
zipformer + w2v2-ctc, augments clean + reverb:0.6+pink:15, 1 generation) ran end to end, all three real.

### Judges (`judges.py`)

Every judge: CPU, deterministic (no sampling, no dither), input peak-normalised to 0.9 and padded with 0.25 s
silence each side (so a judge does not see the level; level reaches it only through clip or noise augments).
No torch is needed. Models come from huggingface.co on first use (`HF_HOME` moves the cache; set `HF_TOKEN`: the
anonymous limit gave HTTP 429 several times on 2026-12-15). Names in brackets are aliases accepted by `get()`;
any other `whisper-<model>` is a faster-whisper model.

| judge | architecture | training data | licence | download |
|---|---|---|---|---|
| `whisper-base` (`whisper-base.en`) | encoder-decoder, 74M, beam 5, temperature 0, CTranslate2 int8 | 680k h web audio | MIT | 145 MB |
| `whisper-small` (`whisper-small.en`) | encoder-decoder, 244M, same | 680k h web audio | MIT | 484 MB |
| `whisper-tiny` (`whisper-tiny.en`) | encoder-decoder, 39M (smoke tests only, not calibrated) | 680k h web audio | MIT | 75 MB |
| `w2v2-base` (`w2v2-ctc`) | wav2vec 2.0 base + CTC, 95M, characters, greedy, no LM, ONNX fp32 | LibriSpeech 960 h | Apache-2.0 | 378 MB |
| `hubert-large` (`hubert`) | HuBERT large + CTC, 316M, characters, greedy, no LM, ONNX fp32 | LibriSpeech 960 h (Libri-Light pretraining) | Apache-2.0 | 1262 MB |
| `zipformer-giga` (`zipformer`) | Zipformer transducer, BPE 500, beam 4, sherpa-onnx int8 | GigaSpeech 10k h | Apache-2.0 | 74 MB |
| `parakeet-tdt` (`parakeet`) | FastConformer TDT transducer, 600M, greedy, sherpa-onnx int8 | NVIDIA Granary English | CC-BY-4.0 | 661 MB |
| `moonshine-base` (`moonshine`) | encoder-decoder, 61M, greedy, sherpa-onnx int8 | about 200k h English | MIT | 287 MB |

Repositories: Systran/faster-whisper-*, Xenova/wav2vec2-base-960h, Xenova/hubert-large-ls960-ft,
k2-fsa/sherpa-onnx-zipformer-gigaspeech-2023-12-12, csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8,
csukuangfj/sherpa-onnx-moonshine-base-en-int8. Kaldi/Vosk: not tried (Moonshine is the fourth family). Whisper download sizes are approximate.

Calibration, 2026-12-15 (`selftest --libri 10 --harvard 20 --augs clean --speed`): corpus WER on 10 real
LibriSpeech dev-clean utterances (`hf-internal-testing/librispeech_asr_dummy` 0-9, CC BY 4.0, mean 11 s) and on 20
eSpeak NG 1.51 (en-us) Harvard sentences (lists 1-2, mean 2.3 s); seconds per clip with 1 / 4 threads. The machine
was shared (load average 10-20 on 4 cores), so the times are upper bounds and 4 threads was often slower than 1:
measure again on an idle machine.

| judge | real WER | eSpeak WER | s/clip real, 1 / 4 thr | s/clip eSpeak, 1 / 4 thr |
|---|---|---|---|---|
| whisper-base | 6.3% | 17.1% | 2.12 / 2.00 | 1.73 / 2.20 |
| whisper-small | 4.7% | 7.0% | 4.57 / 4.79 | 3.76 / 4.14 |
| w2v2-base | 5.5% | 41.8% | 1.23 / 2.21 | 0.36 / 0.69 |
| hubert-large | 4.3% | 25.9% | 2.99 / 4.07 | 0.93 / 1.82 |
| zipformer-giga | 3.9% | 57.0% | 0.22 / 0.66 | 0.08 / 0.29 |
| parakeet-tdt | 2.8% | 5.7% | 1.27 / 2.50 | 0.47 / 1.31 |
| moonshine-base | 7.1% | 12.0% | 0.57 / 1.63 | 0.14 / 0.54 |

All seven hear real speech well (3-7%); they disagree a lot on synthetic speech. The judges with a strong
language model in the decoder (Whisper, Parakeet, Moonshine) repair eSpeak's odd segments from context; the CTC
models with no LM and the small-BPE Zipformer report what the acoustics say ("IT SEEMED TO FELT WELL" for
"It's easy to tell the depth of a well"). That spread is the point: a knob change that helps only the LM judges
is a context effect, one that helps the acoustic judges too is clearer speech.

Under augments, 2026-12-15 (`selftest --libri 3 --harvard 3 --augs ...`; cells: corpus WER % real / eSpeak NG,
3 + 3 clips, so +-10 points is noise on the eSpeak side; stretch and pitch rows from the WSOLA versions):

| judge | clean | tel | pink:10 | rain:10 | reverb:0.6 | reverb:0.6+pink:15 | stretch:1.1 | pitch:+1 | opus:12 | clip:12 |
|---|---|---|---|---|---|---|---|---|---|---|
| whisper-tiny | 0 / 28 | 2 / 56 | 7 / 36 | 15 / 76 | 2 / 40 | 8 / 28 | 2 / 32 | 0 / 40 | 0 / 40 | 7 / 36 |
| whisper-base | 0 / 28 | 0 / 52 | 3 / 32 | 5 / 84 | 2 / 24 | 5 / 24 | 0 / 28 | 0 / 44 | 2 / 40 | 2 / 32 |
| whisper-small | 0 / 16 | 0 / 60 | 3 / 40 | 7 / 68 | 3 / 24 | 2 / 20 | 0 / 24 | 0 / 16 | 0 / 32 | 0 / 12 |
| w2v2-base | 2 / 44 | 3 / 84 | 12 / 56 | 19 / 80 | 10 / 80 | 5 / 68 | 2 / 48 | 2 / 48 | 2 / 56 | 5 / 40 |
| hubert-large | 3 / 32 | 3 / 64 | 5 / 40 | 8 / 72 | 3 / 28 | 2 / 44 | 3 / 44 | 3 / 44 | 3 / 48 | 2 / 36 |
| zipformer-giga | 0 / 60 | 0 / 84 | 2 / 48 | 5 / 84 | 0 / 40 | 2 / 56 | 0 / 56 | 0 / 84 | 0 / 60 | 2 / 52 |
| parakeet-tdt | 2 / 4 | 0 / 48 | 3 / 24 | 7 / 68 | 3 / 8 | 3 / 12 | 2 / 4 | 2 / 12 | 2 / 8 | 3 / 16 |
| moonshine-base | 2 / 20 | 5 / 48 | 7 / 48 | 19 / 68 | 5 / 36 | 14 / 52 | 2 / 24 | 3 / 44 | 5 / 52 | 3 / 28 |

Real speech stays at or under 19% everywhere (rain is the hardest); eSpeak NG falls apart under the telephone
band and rain for every judge, and Parakeet stays best under most conditions. The first stretch and
pitch used librosa's phase vocoder (2048-point default): eSpeak 84-108% and real 5-29% for a 10% stretch or one
semitone. That was the vocoder's smearing, not the condition; WSOLA gives real 0-3% and eSpeak near clean.

Fault found: the Xenova `onnx/model_quantized.onnx` files (int8) are much worse than fp32: on 6 LibriSpeech
utterances wav2vec2 27% against 7%, HuBERT 30% against 6% clean, and HuBERT int8 returned empty text under pink
noise at 10 dB. The judges use fp32 (`onnx/model.onnx`).

### Augments (`augment.py`)

Chain grammar `AUG[:p1[:p2]]` joined with `+`, applied left to right (`reverb:0.6+pink:15`); a `+` before a
digit is a sign (`pitch:+0.5`). Deterministic given the rng (checked: two calls, same output, every augment).
SNR is against active speech power (samples above -40 dB of the peak), as `tools/degrade.py`. Aliases: `lp4k`,
`pink10`, `babble10` (the degrade.py names).

| augment | parameters (default) | what it does |
|---|---|---|
| `clean` | | unchanged |
| `phone` | | band-pass 300-3400 Hz, 4th-order Butterworth, zero phase (= degrade.py phone) |
| `tel` | | 8 kHz, band-pass 300-3400 Hz (causal), 8-bit mu-law (G.711 style), back to 16 kHz |
| `lp` / `hp` | hz (4000 / 300) | 8th-order low-pass / 4th-order high-pass, zero phase |
| `white`, `pink`, `brown` | snr dB (10) | Gaussian noise, flat, 1/f, 1/f^2 (brown high-passed at 20 Hz) |
| `rain` | snr (10), rate drops/s (400) | synthetic rain: pink hiss bed 400-7000 Hz with slow modulation, drop clicks at Poisson times, a third with a Minnaert bubble (decaying chirped sine 1-5 kHz; van den Doel, ICAD 2004). No recording is used |
| `babble` | snr (10), talkers (6) | real speech summed; needs `GECKO_BABBLE_DIR` (write one: `python3 -m geckopeach.harness.data babble <dir>`, LibriSpeech dummy utterances 10-72, CC BY 4.0) |
| `reverb` | rt60 s (0.5), drr dB (8 - 11 x rt60) | convolution with a synthetic room impulse response: direct path, 6-10 early reflections in 5-50 ms, exponentially decaying noise tail with RT60, faster decay above 4 kHz. No measured RIR set: one Hub search ("room impulse response") found none, so none was added |
| `stretch` | factor (1.1) | duration x factor, pitch kept (WSOLA: 30 ms Hann frames, +-10 ms search); 0.9 to 1.1 = +-10% |
| `pitch` | semitones (1) | pitch shift, duration kept: resample, then WSOLA back to the length (checked on a 200 Hz sine: x1.0595 for +1) |
| `speed` | factor (1.1) | tape speed: duration x factor by resampling, pitch moves inversely |
| `gain` | dB (-6) | level (judges normalise level, so it matters only before clip or noise) |
| `clip` | dB (12) | peak to 0 dBFS, +dB, hard clip at +-1 |
| `drop` | pct (10), ms (20) | packet loss: zero random frames |
| `mp3` | kbps (32) | ffmpeg libmp3lame round trip, codec delay removed by cross-correlation |
| `opus` | kbps (12) | ffmpeg libopus (VoIP mode) round trip, delay removed |

The stand-in `_stub_augment.py` resampled for `stretch` and `pitch` (each moved the other); runs made with the
stub are on another scale.

## Naturalness judges (MOS)

Owner, 2026-12-15: the voice is "comprehensible but computery". WER judges see only intelligibility, so an
optimiser could make the voice harsher and still win. `harness/mos.py` adds automatic MOS predictors (no
reference signal): two designs, so a search does not fit one predictor.

    from geckopeach.harness import mos
    mos.get('utmos22').score(x)          # x: float32, 16 kHz, mono -> MOS 1..5 (higher is better)
    mos.get('dnsmos-sig').scores(x)      # one pass: dnsmos-sig, -bak, -ovrl, -p808

| predictor | design | trained on | licence | source | size |
|---|---|---|---|---|---|
| `utmos22` | UTMOS22 strong learner: wav2vec 2.0 SSL + BLSTM + listener embedding (VoiceMOS 2022 winner), ONNX opset 17 | BVCC: MOS of TTS and VC samples | MIT (sarulab-speech/UTMOS22, tarepan/SpeechMOS, ONNX export) | huggingface.co/OpenVoiceOS-Model-Exports/utmos-onnx `utmos22_strong.onnx` (export checked by its author against torch.hub: max deviation 6e-6 MOS) | 411 MB |
| `dnsmos-sig`, `-ovrl`, `-bak`, `-p808` | DNSMOS: small CNNs on the waveform (P.835) and a 120-band log-mel (P.808), upstream polynomial mapping | P.808/P.835 crowd ratings of noisy and noise-suppressed real speech | MIT (microsoft/DNS-Challenge LICENSE-CODE) | huggingface.co/OpenVoiceOS-Model-Exports/dnsmos-onnx; `sig_bak_ovr.onnx` and `model_v8.onnx` are byte-identical to DNS-Challenge `DNSMOS/DNSMOS/` (sha256 checked 2026-12-15) | 1.4 MB |

Not used: NISQA (weights CC BY-NC-SA 4.0, non-commercial), UTMOST (CC BY-NC 4.0), UTMOSv2 (needs torch and timm;
no torch here: download.pytorch.org is not allowed and github.com returned 403 for torch.hub).
Rules: CPU, ONNX, deterministic. Input set to -26 dBFS active speech level (peak limited) so level does not move a
score. DNSMOS uses 9.01 s windows (a short clip is repeated to fill one), as upstream `dnsmos_local.py`.
Speed (4 shared cores, 2 threads): UTMOS22 0.4-0.6 s per 2-3 s clip; DNSMOS about 0.1 s.

Check, 2026-12-15 (`tools/naturalness.py`; 30 clips per row; mean +- SE; real speech on other sentences):

| system | utmos22 | dnsmos-sig | dnsmos-ovrl |
|---|---|---|---|
| real speech, CMU ARCTIC bdl / slt | 4.35 / 4.32 | 3.49 / 3.62 | 3.21 / 3.36 |
| Geckopeach tube man / woman (dcbfb533) | 3.38 / 2.99 | 3.51 / 3.46 | 3.27 / 3.19 |
| eSpeak NG en-us / en-us+f3 | 2.37 / 1.82 | 3.05 / 3.07 | 2.70 / 2.58 |
| ARCTIC bdl + pink noise 5 dB | 1.32 | 3.25 | 1.94 |
| ARCTIC bdl + telephone chain | 3.72 | 3.39 | 3.12 |

UTMOS22 ranks them as a listener would (real > Geckopeach > eSpeak NG; noise and the telephone band lower real
speech). DNSMOS ranks eSpeak NG lowest, but scores Geckopeach as high as real ARCTIC speech: it was trained on
noisy real speech and does not hear synthetic voice quality. Use DNSMOS as a second opinion and a guard against
noise, buzz and distortion; use UTMOS22 as the naturalness objective. Full table: docs/geckopeach-20261215.md,
"Naturalness".

### As a guard or a second objective (`naturalness` in the experiment file)

    naturalness: {mode: guard, judges: {utmos22: 1.0}, augment: clean, max_drop: 0.1}

| key | meaning |
|---|---|
| `mode` | `off` (default), `guard`, `objective` |
| `judges` | predictor -> weight (`utmos22`, `dnsmos-sig`, `dnsmos-ovrl`, `dnsmos-bak`, `dnsmos-p808`); the MOS is the weighted mean |
| `augment` | the one chain the MOS is scored on (default `clean`) |
| `max_drop` | guard: a candidate whose MOS is lower than the mean's (`mu`, same sentences) by more than this ranks worst, as an unsafe one; the heldout gate adopts the mean only if its MOS is not lower than the adopted knobs' by more than this (`MOS-BLOCKED` in the log) |
| `min_mos` | guard: optional absolute floor |
| `weight` | objective: score = WER score + weight x (5 - MOS) / 4 (lower is better; MOS 5 adds 0, MOS 1 adds weight) |

MOS jobs are ordinary jobs (judge `mos:<predictor>`, one per candidate x voice x sentence), so they shard, cache and
resume like ASR jobs. The log shows `MOS mean`, `group`, `rejected` per generation and the heldout MOS of the mean
and the adopted knobs; `report` prints a MOS line (paired difference +- SE) above the WER table (not for `--final`).
Example: `examples/naturalness-smoke.yaml` (guard). Checked 2026-12-15, 1 generation each: guard (max_drop 0.1)
ran, 0 rejected; max_drop -0.5 rejected both candidates and blocked the gate; objective (utmos22 1 + dnsmos-sig
0.5, weight 0.5) ran and adopted.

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
`search.py` optimisers · `runner.py` plan, work, merge, state · `report.py` · `fourjudge.py` (held-out four-judge rule + UTMOS guard for a finished run) · `__main__.py` command line ·
`judges.py` judges · `mos.py` naturalness judges (MOS) · `augment.py` degradations · `text.py` normalising and WER · `audio.py` 16 kHz I/O · `data.py` reference clips (LibriSpeech dummy, eSpeak NG) · `selftest.py` calibration table · `backends.py`, `_stub_*.py` · `Dockerfile` · `ci/geckopeach-tune.yml.template`. Engine side (in `tools/`):
`knobs.mjs` (knob tables, used by render-batch.mjs and check.mjs), `check.mjs --knobs/--only/--json`.
