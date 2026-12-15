# Geckopeach: browser vocal-tract engines and how close they get to state-of-the-art speech (2026-12-15)

Listening bench: https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html
Engine record: [geckopeach-20261215.md](geckopeach-20261215.md). Skill: `geckopeach/skills/geckopeach/SKILL.md`.

## Method

A research subagent read the public pages and repositories. These hosts were blocked in this
session: dood.al, echen01.github.io, arxiv.org, neurips.cc, people.csail.mit.edu. Where a number
comes only from a search snippet of a blocked page, this file says so. The owner also had a Gemini
report; its claims were checked one by one (table below). I built the CHIMERA CLI from source
(commit f462be2, 2026-12-10) and rendered our word lists and sentences with it, so we have one
measured comparison of our own.

## The starting points

| Project | Who, licence | Model | Text to speech | Best published number |
|---|---|---|---|---|
| [Pink Trombone](https://dood.al/pinktrombone/) | Neil Thapen, 2017; MIT (per ports' READMEs) | Kelly-Lochbaum waveguide, 2 updates per sample, nasal branch | No, a manual instrument | AudioMNIST digit classifier: 10.0% (VocalTrax) and 14.5% (Convolutional VocalTrax) of re-synthesised digits recognised (snippet of arXiv 2611.17181) |
| [CHIMERA](https://github.com/jamesondh/chimera-vocal-synth) ([live](https://chimera-vocal-synth.vercel.app/)) | Jameson Hodge, MIT, about 4.1k stars, 548 forks | Branched staggered-grid FDTD airway at 96 kHz, Rust to WASM in an AudioWorklet; parametric or two-mass glottis; Reynolds-number turbulence; yielding walls; CLAP/VST3/AU plugins | Yes: English (CMUdict + rules), Turkish, Finnish, IPA; singing in more languages | Its own docs/speech-comparison.md: Whisper WER about 37% (real TSP speakers 2.7%); TSP speech distance 1.646 at the 2026-11-07 baseline, 0.795 after batch 3, real-speaker median 0.277 |
| [Voice Workshop](https://github.com/MithrilMan/voice-workshop) ([live](https://mithrilman.github.io/voice-workshop/)) | Fabio Angela (MithrilMan), Apache-2.0 | Kelly-Lochbaum waveguide, 44 sections, Story 2008 MRI vowel areas; frequency-domain reference (Sondhi and Schroeter) | Yes: English via misaki (89,321 words), about 70 other languages via ipa-dict and CharsiuG2P in ONNX | None for the tract voice. Sister project teacher-in-the-loop (8M-parameter Kokoro students, about 9 MB int8 ONNX): UTMOS 4.47 (af_heart), teacher 4.52 |
| [Reconstructing the vocal tract](https://echen01.github.io/vocal-tract/) (diffTLM) | Chen, Lee, Sitzmann, NeurIPS 2026, arXiv 2609.36737; licence not found | Differentiable frequency-domain transmission line, forward and backward pass in WebGPU | No: it fits tract shape to audio (the inverse problem) | SI-SDR, STOI, PESQ (Squim); no nasal tract (not in the MRI frames). Numbers not readable here |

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
| SPARC (Cho et al., arXiv 2406.12998) | 14-channel EMA articulatory code + neural vocoder | 5.43% LibriTTS-R, 3.73% VCTK | 3.82 / 3.67 |
| CHIMERA | physical model, no neural audio | about 37% (its own Whisper test) | |

So: articulatory *control* with a neural vocoder (SPARC) is already near real speech. A pure physical
model in the browser (CHIMERA, the best measured) is about 15 times worse in word errors than real or
neural speech. No browser physical model has a published listening score.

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

## Gemini claims, checked

Verified: CHIMERA author, MIT, about 4.1k stars, Rust/WASM FDTD, plugins, languages; TSP 1.646 vs 0.277
(it is the baseline; 0.795 later); Voice Workshop author, Apache-2.0, Story 2008, misaki (English only);
teacher-in-the-loop is int8 ONNX Kokoro students (about 9 MB); diffTLM authors, venue, arXiv id, WebGPU;
no nasal tract; Pink Trombone derivatives; AudioMNIST 10.0%/14.5%; SPARC numbers.
Wrong: 547 forks (548); UTMOS "4.36-4.47" (4.47, 3.88, 3.70). Not found: "9.17 MB", "3.29-4.33% WER",
"Spotlight", "RTX 4090", "32 sections", "beats TensorTract2 on 11 languages", "-26.6 dB SI-SDR",
"86.7% real speech", a November 2026 creation date.

## What to do next, in order

1. Frication: noise sources at the constriction exit with a jet/obstacle model and the right centroid
   (about 4-8 kHz for /s/), and keep fricative noise in codas. Target: the "that" and "can/cad" collapses.
2. Spectral balance: compare long-term spectra of our sentences with eSpeak and CHIMERA; correct the glottal
   tilt and the lip radiation so 1-4 kHz energy is near natural speech.
3. Adopt CHIMERA's measurement: Whisper WER needs huggingface.co (blocked here); a per-phone spectral
   distance against real speakers (TSP corpus) shows which phone classes fail.
4. Fit articulation to a teacher: use the differentiable frequency-domain tract we already have
   (`src/transfer.js`, `src/gpu-fit.js`) to fit per-phone area targets and timing to real or neural speech,
   the approach of diffTLM and Convolutional VocalTrax; SPARC's 50 Hz EMA features are a ready target set.
5. Only if 1-4 stall: an FDTD airway like CHIMERA's (DC aerodynamics, Reynolds-number turbulence,
   yielding walls) in place of Kelly-Lochbaum.

## Files

- Bench page: `geckopeach/bench.html`, data `geckopeach/bench/bench.json`, clips `geckopeach/bench/audio/` (2.3 MB MP3).
- Rebuild: `node geckopeach/tools/intelligibility.mjs <dir>`, render the CHIMERA words into `<dir>/chimera-male|female`
  and add them to the manifest, `python3 -I geckopeach/tools/asr-score.py <dir> > asr.txt`,
  `python3 -I geckopeach/tools/bench-build.py <dir> <chimera-binary> asr.txt`.
- CHIMERA clips: MIT licence, Copyright (c) 2026 Jameson Hodge; notice on the bench page.
