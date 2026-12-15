# Geckopeach: browser vocal-tract engines and how close they get to state-of-the-art speech (2026-12-15)

Listening bench: https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html
Engine record: [geckopeach-20261215.md](geckopeach-20261215.md). Skill: `geckopeach/skills/geckopeach/SKILL.md`.

## Method

A research subagent read the public pages and repositories. In the first pass the environment's
network blocked dood.al, echen01.github.io, arxiv.org and mithrilman.github.io. The owner allowed
them the same day, and I then read the pages with headless Chromium and curl: the Pink Trombone
source, the diffTLM project page, the diffTLM paper (arXiv HTML 2609.36737v1), the Convolutional
VocalTrax paper (arXiv HTML 2611.17181v1) and the diffTLM LICENSE. Every number below is from a
page read in full, except where marked. The owner also had a Gemini
report; its claims were checked one by one (table below). I built the CHIMERA CLI from source
(commit f462be2, 2026-12-10) and rendered our word lists and sentences with it, so we have one
measured comparison of our own.

## The starting points

| Project | Who, licence | Model | Text to speech | Best published number |
|---|---|---|---|---|
| [Pink Trombone](https://dood.al/pinktrombone/) | Neil Thapen, version 1.1, March 2017; MIT (notice in the page source) | Kelly-Lochbaum waveguide, 2 updates per sample, nasal branch | No, a manual instrument | AudioMNIST, 600 recordings, classifier trained on real speech: real 86.7%, VocalTrax re-synthesis 10.0% (chance), Convolutional VocalTrax 14.5% (arXiv 2611.17181, Table 3) |
| [CHIMERA](https://github.com/jamesondh/chimera-vocal-synth) ([live](https://chimera-vocal-synth.vercel.app/)) | Jameson Hodge, MIT, about 4.1k stars, 548 forks | Branched staggered-grid FDTD airway at 96 kHz, Rust to WASM in an AudioWorklet; parametric or two-mass glottis; Reynolds-number turbulence; yielding walls; CLAP/VST3/AU plugins | Yes: English (CMUdict + rules), Turkish, Finnish, IPA; singing in more languages | Its own docs/speech-comparison.md: Whisper WER about 37% (real TSP speakers 2.7%); TSP speech distance 1.646 at the 2026-11-07 baseline, 0.795 after batch 3, real-speaker median 0.277 |
| [Voice Workshop](https://github.com/MithrilMan/voice-workshop) ([live](https://mithrilman.github.io/voice-workshop/)) | Fabio Angela (MithrilMan), Apache-2.0 | Kelly-Lochbaum waveguide, 44 sections, Story 2008 MRI vowel areas; frequency-domain reference (Sondhi and Schroeter) | Yes: English via misaki (89,321 words), about 70 other languages via ipa-dict and CharsiuG2P in ONNX | None for the tract voice. Sister project teacher-in-the-loop (8M-parameter Kokoro students, about 9 MB int8 ONNX): UTMOS 4.47 (af_heart), teacher 4.52 |
| [Reconstructing the vocal tract](https://echen01.github.io/vocal-tract/) (diffTLM) | Chen, Lee, Sitzmann (MIT CSAIL, MIT RLE, KAIST), NeurIPS 2026 Spotlight, arXiv 2609.36737; code github.com/echen01/diffTLM, MIT (bundled StyleGAN code keeps its own licence) | Differentiable frequency-domain transmission line (chain matrices per frequency, N = 32 sections, 25 ms windows, overlap-add), differentiable turbulence gating for consonants; forward and backward pass in WebGPU. 70x faster than its time-domain solver on an RTX 4090; 71.5x real time | No: it fits tract shape to audio (the inverse problem) | Copy-synthesis of LibriTTS-R (Table 1): SI-SDR 16.4 dB, STOI 0.93, PESQ 1.98 (time-domain solver: 7.3 dB, 0.77, 1.55). Speech autoencoder, Wav2Vec 2.0 encoder to area function to simulator (Table 3, Whisper-type WER): English 5.30% (ground truth 3.91%, TensorTract2 13.00%); better than TensorTract2 in WER in all 9 languages that report WER. No nasal tract (not in the MRI frames) |

Derivatives of Pink Trombone: zakaton/Pink-Trombone (web component, GPL-3.0), chdh/pink-trombone-mod
(TypeScript, MIT), lostmsu/pink-trombone (Rust), cutelabnyc/pink-trombone-cpp, bgola/supercollider-pinktrombone,
VocalTrax (Mo et al., NeurIPS 2024 workshop, differentiable), Convolutional VocalTrax (Zang, Mohapatra,
Leistikow, Cook). No named downstream project of CHIMERA, Voice Workshop or diffTLM was found.

## State of the art, for scale

| System | Kind | WER | MOS / UTMOS |
|---|---|---|---|
| Real speech (LibriTTS-R / VCTK, as scored in SPARC) | | 4.22% / 1.66% | 4.01 / 3.65 |
| F5-TTS | neural, flow matching | 2.42% (LibriSpeech-PC test-clean); 2.20% in a re-run | UTMOS 3.93 (re-run) |
| Kokoro-82M | neural, small | | UTMOS about 4.46-4.52 |
| diffTLM autoencoder (copy-synthesis from real speech, not TTS) | physical tube, area function from a neural encoder | 5.30% English | |
| SPARC (Cho et al., arXiv 2406.12998) | 14-channel EMA articulatory code + neural vocoder | 5.43% LibriTTS-R, 3.73% VCTK | 3.82 / 3.67 |
| CHIMERA | physical model, no neural audio | about 37% (its own Whisper test) | |

So: articulatory *control* with a neural vocoder (SPARC) is already near real speech. A physical tube
with no neural audio can also be near real speech when its shapes come from real speech: diffTLM's
autoencoder gets 5.30% English WER against 3.91% for the recordings. That is copy-synthesis (it has the
answer as input), not text to speech. A physical model that speaks from text (CHIMERA, the best measured)
is about 15 times worse in word errors than real or neural speech. The gap is in the control (shapes and
timing from text), more than in the tube acoustics. No browser physical model has a published listening score.

## Our measurement (PocketSphinx, closed sets, 44 words per engine)

Same words, same scorer (`geckopeach/tools/asr-score.py`). Chance is 8-10%.

| Engine | vowels /12 | onsets /12 | codas /10 | digits /10 | all |
|---|---|---|---|---|---|
| CHIMERA male | 6 | 6 | 3 | 9 | 55% |
| eSpeak NG | 8 | 4 | 3 | 8 | 52% |
| CHIMERA female | 3 | 7 | 2 | 7 | 43% |
| Geckopeach man | 2 | 5 | 2 | 4 | 30% |
| Geckopeach boy | 4 | 3 | 3 | 3 | 30% |
| Geckopeach woman | 1 | 3 | 2 | 4 | 23% |
| Geckopeach girl | 3 | 3 | 1 | 2 | 20% |

Patterns in our confusions: codas collapse to "can"/"cad" (final /p t k s ʃ f/ are lost); fricative
onsets become "that" (sat, fat, vat, hat > that); h-V-d vowels mostly become "head"/"hod". The first two
agree with CHIMERA's own finding of weak sibilants and weak fricatives. The vowel collapse is not
explained by formants (measured within 4% of targets for the man voice); suspects are vowel duration,
the /h/ onset, spectral tilt and too little 1-4 kHz energy, which CHIMERA also reports for itself.

## Whisper scores (open vocabulary; added 2026-12-15, engine v1)

Tool: `geckopeach/tools/whisper-score.py` (faster-whisper 1.2.1, int8 on CPU, temperature 0, beam 5),
with `render-sentences.py` (Harvard sentences, IEEE 1969, lists 1 and 2: 20 sentences, 158 words) and
`degrade.py` (conditions). Real speech: 10 LibriSpeech dev-clean utterances from
`hf-internal-testing/librispeech_asr_dummy` on Hugging Face (CC BY 4.0); utterances 11-73 make the babble.
Install: `pip install --break-system-packages faster-whisper scipy`; models `Systran/faster-whisper-small.en`
and `-base.en`, downloaded from huggingface.co (files served from us.aws.cdn.hf.co and cas-server.xethub.hf.co).

Sentence WER, small.en (lower is better; phone = 300-3400 Hz band, lp4k = low-pass 4 kHz, noise at 10 dB SNR):

| Engine | words (44, open set) | clean | phone | lp4k | pink10 | babble10 |
|---|---|---|---|---|---|---|
| Real speech (LibriSpeech) | | 5% | 6% | 5% | 6% | 8% |
| eSpeak NG | 43% | 9% | 31% | 29% | 19% | 42% |
| CHIMERA male | 32% | 23% | 20% | 20% | 53% | 39% |
| CHIMERA female | 30% | 23% | 31% | 27% | 54% | 68% |
| Geckopeach man | 7% | 75% | 84% | 75% | 85% | 88% |
| Geckopeach woman | 5% | 92% | 86% | 81% | 98% | 92% |
| Geckopeach boy / girl | 7% / 5% | | | | | |

Same set, base.en: real speech 7 7 6 9 13%; eSpeak NG 16 49 47 33 42%; CHIMERA male 23 27 29 59 52%;
CHIMERA female 29 35 35 67 66%; Geckopeach man 66 66 63 94 91%; woman 83 82 77 104 96% (WER can pass 100%
when Whisper adds words). Single words with base.en: eSpeak NG 18%, CHIMERA 23-25%, Geckopeach 7-11%.
The sentence ranking (eSpeak NG, then CHIMERA, then Geckopeach) is the same with both models; base.en
is weaker on single words and on eSpeak NG in the band-limited conditions.

Model choice. On eSpeak NG's 20 sentences plus the 10 real utterances: base.en 15.8% / 6.7% WER at
1.04 s per sentence (1 job) and 0.65 s (`--jobs 4`); small.en 8.9% / 4.7% at 3.1 s and 1.5 s.
The full runs (858 clips, 4 jobs, with other jobs on the machine, load 6-13) took 1.09 s per clip for
base.en and 1.57 s for small.en. Use small.en for reported numbers and base.en as the reward in an
optimiser loop; check a base.en gain with small.en before accepting it.

Checks of the scorer: eSpeak NG at 80, 175 (default), 350 and 500 words per minute scores 6%, 13%, 68%,
94% WER (small.en), monotonic as expected. Real speech scores 4.7% clean; the remaining errors are proper
names (Linnell, Leighton). CHIMERA's own report gives about 37% WER on its sentences; we measure 23%
on the Harvard sentences.

What it shows about Geckopeach v1: Whisper recovers some words in sentences ("Rice is often heard in
oven bowl") but almost no isolated word: open vowels survive, onsets and codas do not (heed>wait,
cat>get, sat>that, cash>eh). This agrees with PocketSphinx: consonants first.

## Gemini claims, checked

Verified on the second pass (pages read in full): diffTLM "Spotlight" (project page), "70x" and "RTX 4090"
(paper and page), "32 sections" (N = 32 in the runtime test), "beats TensorTract2 across 11 languages"
(Table 3: better WER in the 9 languages with WER; Chinese and Japanese report CER only, also better),
"86.7% real speech" (arXiv 2611.17181, Table 3). Still wrong: "-26.6 dB SI-SDR". No negative SI-SDR is in
the paper; 26.61 is TensorTract2's Portuguese WER in Table 3. The paper's SI-SDR is +16.4 dB.

Verified on the first pass: CHIMERA author, MIT, about 4.1k stars, Rust/WASM FDTD, plugins, languages; TSP 1.646 vs 0.277
(it is the baseline; 0.795 later); Voice Workshop author, Apache-2.0, Story 2008, misaki (English only);
teacher-in-the-loop is int8 ONNX Kokoro students (about 9 MB); diffTLM authors, venue, arXiv id, WebGPU;
no nasal tract; Pink Trombone derivatives; AudioMNIST 10.0%/14.5%; SPARC numbers.
Wrong: 547 forks (548); UTMOS "4.36-4.47" (4.47, 3.88, 3.70). Not found: "9.17 MB", "3.29-4.33% WER",
a November 2026 creation date.

## What to do next, in order

1. Frication: noise sources at the constriction exit with a jet/obstacle model and the right centroid
   (about 4-8 kHz for /s/), and keep fricative noise in codas. Target: the "that" and "can/cad" collapses.
2. Spectral balance: compare long-term spectra of our sentences with eSpeak and CHIMERA; correct the glottal
   tilt and the lip radiation so 1-4 kHz energy is near natural speech.
3. Adopt CHIMERA's measurement: Whisper WER is now in place (section above, `tools/whisper-score.py`);
   still to add, a per-phone spectral distance against real speakers (TSP corpus) to show which phone
   classes fail.
4. Fit articulation to real speech: diffTLM shows that this is where the gain is (5.30% WER with shapes
   from real speech). Its code is MIT, so its encoder and frequency-domain simulator can be studied directly.
   Fit articulation to a teacher: use the differentiable frequency-domain tract we already have
   (`src/transfer.js`, `src/gpu-fit.js`) to fit per-phone area targets and timing to real or neural speech,
   the approach of diffTLM and Convolutional VocalTrax; SPARC's 50 Hz EMA features are a ready target set.
5. Only if 1-4 stall: an FDTD airway like CHIMERA's (DC aerodynamics, Reynolds-number turbulence,
   yielding walls) in place of Kelly-Lochbaum.

## Files

- Bench page: `geckopeach/bench.html`, data `geckopeach/bench/bench.json`, clips `geckopeach/bench/audio/` (2.3 MB MP3).
- Rebuild: `node geckopeach/tools/intelligibility.mjs <dir>`, render the CHIMERA words into `<dir>/chimera-male|female`
  and add them to the manifest, `python3 -I geckopeach/tools/asr-score.py <dir> > asr.txt`,
  `python3 -I geckopeach/tools/bench-build.py <dir> <chimera-binary> asr.txt`.
- Whisper: `python3 -I geckopeach/tools/render-sentences.py <dir> <chimera-binary>`, then
  `GECKO_BABBLE_DIR=<speech-wavs> python3 -I geckopeach/tools/whisper-score.py <dir> --model small.en --jobs 4 --conditions clean,phone,lp4k,pink10,babble10`,
  then `python3 -I geckopeach/tools/bench-build.py scores --whisper <dir>/whisper.json --label "<label>"`.
- A/B after an engine change: the v1 clips are frozen in `bench/audio/gecko-v1-man|woman`
  (`bench-build.py freeze`, done 2026-12-15). Render new words with `node geckopeach/tools/intelligibility.mjs <dir>`,
  then `python3 -I geckopeach/tools/bench-build.py gecko <dir> --whisper <dir>/whisper.json --label "<date>, engine v2, Whisper small.en"`.
- CHIMERA clips: MIT licence, Copyright (c) 2026 Jameson Hodge; notice on the bench page.
