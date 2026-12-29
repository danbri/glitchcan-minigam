# The sound of man 3, trained on GitHub (from 24 December 2026)

Plan: [docs/geckospeach-plan-sound-20261224.md](../../../docs/geckospeach-plan-sound-20261224.md) section 5 (b). Frame and rules: [../README.md](../README.md). No person has listened to anything of this folder. A number here does not say that a voice is natural.

**Question:** does a discriminator in the training bring our network nearer to a person, with the same engine, page and file size?

## What runs
- `../sound.sh` = one leg: programs, data, training, network file, clips, numbers. `train.py` = the trainer.
- **Start:** `../../research/natural-20261222/g4four/nets/h1t.pkl`, the network of man 3 on the homepage (four speakers, ten persons). Its optimiser state was not kept, so all arms start with an empty one.
- **Trainer:** the plan named `g4man/train6.py`. That is the trainer of the network of ONE man. Man 3 comes from `g4four/train.py`, so this one is the base: the same data, persons, spectral loss, HuBERT loss and weights.
- **Arms:** `control` = this loss. `disc` = the same + six small networks (0.1 million values together) on log spectra with windows of 4 to 128 ms, least squares and features. The two arms of a seed have the same crops, order and random numbers.
- **Two more arms, each with one more goal and no discriminator:** `band` = the regular and the irregular part of the voice in 5 bands (`g4man/bandloss.py`; for the network of one man it repaired the breath, and `g4four` named it as the next repair for man 3). `period` = the same two parts in 5 bands and 5 parts of EACH period (`cellloss` of `r3net/net3.py`), because the phase and the beat are damage in all our sounds. Weight: the gradient in the network is at the start as large as that of the spectral loss (`extra.json`: 0.40 and 0.58; median of ten persons, 10 crops each, measured on a runner; cosine with the spectral gradient 0.27 to 0.55).
- **One step** = 4 crops of 1.2 s (4.8 s of speech) of 4 of the 10 persons, on 4 cores.
- **Rate:** 0.0005 (network), falls by half each 50,000 steps, not under 5 %. It depends only on the step number, so the length of a leg changes nothing. Rate of the discriminators: 1/100 of the 0.001 of the earlier training.
- **The network that is heard** is a running mean of the weights (earlier training: over 1,000 steps; here it grows with the step number to 5,000).
- **Until step 1,000** only the discriminators learn in `disc`; the voice learns as in `control`. Then the size of their gradient at the wave is set one time to a half of that of HuBERT, and comes in over 500 steps.
- **No easy mark:** the discriminators see both sounds from 100 Hz to 7 kHz only, with the same added noise 50 dB under speech, and nothing after the end of a sentence.
- **Stop rules:** right in over 95 % in 2,000 steps -> their rate / 3, one time; again -> the arm stops. Loss not finite in 3 steps -> back to the last good state with half of the rate, one time; again -> stop.

- **Arm `hear` (29 December 2026):** `control` + the sound picture of the recording as an input. It is a test and not text to speech. Reasons, limits and checks: [HEAR.md](HEAR.md).
- **Repairs of 29 December, for all arms:** the closing time of the pulse exactly at 1 (`lf()` in `diff/scripts/model.py`), the overflow with four closed places (`tract.c`), and values that are missing: they are left out and counted, never added as 0 (`train.py`, `measure.py`, `result.mjs`, `tools/export-net.py`). Three old results have the old fault: `control-1` leg 14 and 22, `band-0` leg 2.
- **Training sentences without dropout** are measured beside the held-out ones at the start and at the end of a leg, for each person (`persons` in `result.json`).

## Data
CMU ARCTIC (Kominek and Black), copy https://huggingface.co/datasets/MikhailT/cmu-arctic at a fixed revision, speakers bdl, rms, slt, clb, sentences a0001 to b0148: 2,316 sentences, 126 minutes. HuBERT base: https://huggingface.co/facebook/hubert-base-ls960 . Each file is checked by its sha256.
`kit/` (14 MB) holds what took long to compute: phone times, closure instants, planner tracks, releases, constants of the tubes. `kit.py` made it, `data.py` makes the training data on the runner.
The sets T20 and V are never trained. T20 is not on the runner at all. V is only measured.

## Numbers in result.json
- `heldout_spectral`, `heldout_hubert`: the two losses on V, mean of the four speakers. Lower = nearer to the recordings in this measure. `disc` can be worse here and better for a person.
- `bdl_...`, `man3_...`: `measure.py`, distances of `plansound/damage.py` on 20 sentences of V at the recorded times. `level` = colour in 20 ms (dB), `beat` = form of the loudness inside 20 ms, `border` = only the 10 ms on each side of a border of two sounds. `man3` is another person than the recording, so his distance cannot be zero.
- The plan wants borders and beat 20 % under `control`. That is a reason to listen, not a result.
- `discriminators_right`: 0.5 = they cannot tell our sound from a recording; 1 = always right.

## Compare
Take the same STEP of two arms, not the same leg: `control` makes more steps in an hour. `net/net-man3.bin` of a leg has the format of `geckopeach/data/net-man3.bin`; The network for more training is `ema.pkl` in the artifact `state-sound-<arm>-<seed>` of the run (kept 21 days).

## Test of the discriminators alone (written 24 December, 21:39 UTC, before the numbers)
Reason: in the first tests they were right in 0.46 to 0.53 of the cases (0.5 = guess) after 360 to 971 steps, but their push on the voice was scaled up to a half of that of HuBERT.
`sound.sh ... judges 0|1`: the voice of today is frozen; 600 crops to learn (training sentences), 60 held out (set V), 1,000 steps of 4 crops.
Rates 0.00001 (the plan), 0.0001, 0.0003, 0.001 with 16 channels; 32 channels with 0.0001 and 0.0003. Two checks of the program: equal sounds (must stay at 0.5), and an echo of 2.5 ms on the recording (must be found).
`right` = share of the correct small pieces of a spectrogram; `pair` = share of the crops where the recording gets the higher mean than our copy of it.
**Forecast:** the rate of the plan stays under 0.55; 0.0003 comes over 0.65 in three or more windows; `equal` stays at 0.48 to 0.52; `defect` comes over 0.8.
**Rule:** the rate for the training = the lowest one that comes over 0.65 (mean of the six windows, held out) in 1,000 steps. If none does, the arm `disc` ends and its runners go to other work.
