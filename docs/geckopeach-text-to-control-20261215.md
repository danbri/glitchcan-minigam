# Geckopeach: a learned text-to-control model, teachers, and an expressive layer (2026-12-15)

Owner questions, 2026-12-15:

- "We could end up with a smallish nn ml/ai model for text to geckospeech control codes (and will probably need that
  given need for all languages). Anything existing we can lora?"
- "Can we distill from neural models later to gain quality?"
- "We will want a model that is minimalist but language neutral and a model with enough knowledge of the cultural and
  linguistic content that it could start to emote nicely - sarcasm, fear etc., EVENTUALLY".

This note is a design and a survey. No code changed. One probe was run (section 3.1: Kokoro's duration, F0 and
energy predictors read out of the public ONNX file on this CPU).

Related records:
- Engine record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-20261215.md
- Earlier control-model plan and the ceiling experiment:
  https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-control-model-20261215.md
- Landscape: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-landscape-20261215.md
- Skill: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md
- Live voice: https://danbri.github.io/glitchcan-minigam/geckopeach/ ; bench:
  https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html ; WER history:
  https://danbri.github.io/glitchcan-minigam/geckopeach/wer-history.html

## 0. Summary

1. **No existing model outputs controls for a physical tract, so there is nothing to LoRA directly.** What exists:
   neural TTS models whose *front half* (text encoder, duration, F0 and energy predictors) is useful, and
   articulatory inversion models (SPARC) that turn real speech into 12-channel EMA plus pitch and loudness. The
   route is distillation, not LoRA: teachers make labels, a small student of our own learns them.
2. **Two layers**, as the owner asks:
   - **Core** (now/next): language-neutral, small, in the browser. Input: IPA segments as phonological feature
     vectors, plus stress, tone, boundaries and a prosody specification. Output: Geckopeach control tracks at
     100 Hz. No lexicon, no language knowledge inside.
   - **Expressive layer** (eventually; a hand-written version now): reads text and context, and writes a
     **prosody specification** (section 5) with per-phrase and per-syllable targets: F0 level, range and contour,
     tempo, pauses, effort, voice quality. It can be an LLM, a small classifier, markup, or a person.
3. **Best first teacher: Kokoro-82M** (Apache-2.0 weights, 8 languages). Its public int8 ONNX file gives, with two
   extra graph outputs and no PyTorch, per-phoneme durations (25 ms units) and F0 in Hz and energy at 80 Hz
   (verified here, section 3.1). So prosody transfer from Kokoro to Geckopeach is cheap and needs no aligner.
4. **Second teacher: SPARC** (code and weights MIT on PyPI and Hugging Face) for articulator labels from real
   speech; it is an initialiser for our own analysis-by-synthesis fit, not ground truth for our tube.
5. **First experiment** (section 9): Kokoro durations, F0 and energy on the 30 held-out sentences, rendered by
   the Geckopeach man, scored with the four harness judges and UTMOS22. Goal: UTMOS22 up from 3.38 with no WER loss.
   About 1 hour of work and 30 CPU minutes.

Current state, for scale (master 00770818 and later; skill and engine record): man ~9% WER Parakeet-TDT, ~19%
Whisper small.en (30 held-out Harvard sentences, clean); UTMOS22 man 3.38, woman 2.99, real ARCTIC speech 4.3,
eSpeak NG 2.4/1.8. Owner: "comprehensible but computery".

## 1. What the controls are now (the output space)

Read from `geckopeach/src/articulators.js`, `planner.js` and `engine.js` on master a22e478b.

The planner does not output frames. `plan()` returns events `{ t, pri, a?, s?, f0?, label? }`; each sets *targets*.
The engine moves articulators to targets with critically damped dynamics (`OMEGA`, rad/s) and smooths source
targets with time constants (`SMOOTH`, s).

| group | tracks | dynamics in the engine |
|---|---|---|
| articulators `a` (`ART`, 11) | q0, q1, q2, q3 (vowel shape modes), lipAp (cm), lipLen, tipPlace, tipDeg, bodyPlace, bodyDeg, velum | second order, OMEGA 26 (velum) to 80 (tipPlace) |
| smoothed source `s` (9) | lung, effort, voicing, aspiration, abduct, fricGain, Rd, expand, vibratoDepth | first order, SMOOTH 6 ms (fricGain) to 150 ms (vibratoDepth) |
| stepped source `s` (9) | fricFreq, pkHz, pkDb, lpHz, burstGain, teeth, lips, jaw, vibratoHz | set at the event |
| pitch | f0 (Hz) | `f0Smooth` in the engine |

Per-voice constants that are *not* per-event today: jitter, shimmer, aspiration base, tract length. There is no
creak (irregular, low-rate glottal pulses) and no per-event jitter. Section 6 needs those for affect; they are
engine work, not model work.

**Proposed student output, 100 Hz frames, 32 numbers per frame**: the 11 articulator targets, lung, effort,
voicing, aspiration, abduct, fricGain, fricFreq (log), burstGain (as an impulse flag frame), Rd, expand, teeth,
lips, jaw, f0 (semitones re the voice), and 4 reserved (creak, jitter, tremor, a spare). A thin adapter turns frames
into events (one event per 10 ms is already used: the ceiling experiment's condition B put recorded f0 into the plan
every 10 ms). The engine dynamics stay, so the student predicts *targets*, as the rules do, and the tube's own
smoothing stays physical.

Two output modes, in order:
- **next**: a residual per phone segment on the rule planner (the 16-number delta of the control-model doc), plus
  durations and an F0 contour. A zero output is today's voice.
- **eventually**: full 100 Hz target frames, with the rule planner as the teacher for the frames the data does not
  cover.

## 2. Input representation (language-neutral core)

Per segment (one IPA phone):
- **PanPhon features**: 24 ternary features per IPA segment (`syl son cons cont delrel lat nas strid voi sg cg ant
  cor distr lab hi lo back round velaric tense long hitone hireg`; header of `panphon/data/ipa_all.csv`, checked
  2026-12-15). Licence MIT (PyPI metadata). A feature vector, not a phone id, is what makes the core
  language-neutral: an unseen phone is a new point in the same space.
- **Segment extras**: length (short/long/overlong), nasalised, syllabic, place-of-articulation one-hot for the
  constriction (labial ... glottal: the same places as `PLACE` in articulators.js).
- **Prosodic position**: syllable position (onset/nucleus/coda), stress level (0/1/2), lexical tone (as 5-level
  Chao numbers or none), word, phrase and utterance boundaries, distance to the next boundary.
- **Prosody specification** (section 5): per-syllable targets from the expressive layer or from defaults.

Language knowledge stays outside: text normalisation, G2P, stress and tone assignment are a per-language front
end (section 4). The core sees only IPA, features, stress or tone, boundaries and the prosody spec.

## 3. Teachers

### 3.1 Kokoro-82M (neural, text in): the prosody teacher

Verified 2026-12-15:
- Weights: Apache-2.0 (https://huggingface.co/hexgrad/Kokoro-82M, card; code https://github.com/hexgrad/kokoro
  LICENSE is Apache-2.0, read on raw.githubusercontent.com). 82M parameters, StyleTTS 2 architecture with an
  ISTFTNet decoder. Card: "Decoder only: no diffusion, no encoder release" (the style encoder and the style
  diffusion are not published; voices are fixed style vectors, `voices/*.bin`, 510 x 256 float32 each).
- Languages and voices (VOICES.md): American English 20, British English 8, Japanese 5, Mandarin 8, Spanish 3,
  French 1, Hindi 4, Italian 2, Brazilian Portuguese 3 (54 voices). The card says non-English "may be absent or thin
  due to weak G2P and/or lack of training data".
- Training data (card): "permissive/non-copyrighted audio", including synthetic audio from closed commercial TTS;
  CC BY data from Koniwa and SIWIS is listed. Total a few hundred hours.
- Input is IPA-like phoneme tokens (178-entry vocab in config.json, misaki's symbols: for example `A`=eɪ,
  `O`=oʊ, `I`=aɪ, `W`=aʊ, `ʤ`, `ʧ`, stress `ˈ ˌ` before the vowel), plus a 256-dim style vector and a speed.
- The predictors are separate modules (`kokoro/model.py`, `kokoro/modules.py`): `bert` (ALBERT, 12 layers, 768),
  `bert_encoder`, `predictor` (`ProsodyPredictor`: `text_encoder`, `lstm`, `duration_proj`, `F0Ntrain` with
  `F0_proj` and `N_proj`), then `text_encoder` and `decoder`. In PyTorch they can be called without the decoder.
- ONNX: https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX (Apache-2.0, transformers.js). Files from 86 MB
  (`model_q8f16.onnx`) to 326 MB (fp32). The graph's only output is `waveform`, but the intermediate tensors exist.
  **Probe (this container, onnxruntime 1.29 CPU, `model_quantized.onnx`, 92 MB):** adding `/encoder/Round_output_0`,
  `/encoder/F0_proj/Conv_output_0` and `/encoder/N_proj/Conv_output_0` as graph outputs gives:
  - durations per input token, in units of 600 samples at 24 kHz = **25 ms** (122 units = 73,200 samples = 3.05 s for
    "The birch canoe slid on the smooth planks." with voice am_michael);
  - **F0 in Hz at 80 Hz** (244 frames, twice the duration frames; voiced values 65-155 Hz, unvoiced near 3-12);
  - energy `N` at 80 Hz (log-like, range -9.9 to 8.6 in that sentence).
  One run with the decoder took 7 s for 3 s of audio on a loaded 4-core machine; a graph cut after the predictors
  would skip the decoder (not measured).
- Browser: `kokoro-js` 1.2.1 on npm (Apache-2.0) runs this ONNX with transformers.js; it depends on `phonemizer`
  1.2.1 (see 4.2 for its licence question).

Use: (a) durations, F0 and energy as prosody targets for any sentence in its 8 languages, with no alignment step;
(b) its audio as the spectral target of an analysis-by-synthesis fit (3.3), with exact phone times from (a).
Limit: one style per voice, no emotion control (no encoder released), so it is not an affect teacher.

### 3.2 SPARC (real speech in): the articulation initialiser

Verified 2026-12-15 (paper https://arxiv.org/abs/2406.12998 read in HTML; code README on raw.githubusercontent.com):
- Code: https://github.com/cheoljun95/Speech-Articulatory-Coding, `pip install speech-articulatory-coding`
  (PyPI 0.1.0, licence MIT in PyPI metadata). No LICENSE file was found at the repository root (main and master).
  Weights: https://huggingface.co/cheoljun95/Speech-Articulatory-Coding, card `license: mit`; three 66 MB
  checkpoints (`en` LibriTTS-R; `en+` adds LibriTTS and EXPRESSO; `multi` adds Multilingual LibriSpeech, AISHELL, JVS,
  KSS) and the 107 KB linear inversion `wavlm_large-9_cut-10_mngu_linear.pkl`.
- Output (README): at 50 Hz, `ema` (L, 12): TDX TDY TBX TBY TTX TTY LIX LIY ULX ULY LLX LLY (tongue dorsum, blade,
  tip; lower incisor; upper and lower lip), `loudness`, `pitch`, `periodicity`; plus a 64-dim speaker embedding.
- Method (paper): a *linear* map from WavLM layer 9 to EMA, trained by least squares on one speaker, MNGU0
  (75 minutes of EMA). PCC 0.878 on MNGU0; 0.739 (MOCHA) and 0.761 (HPRC) after an affine map to those speakers.
  Resynthesis (Whisper large-v3 WER / human MOS / UTMOS): LibriTTS-R 5.43% / 3.82 / 4.12 (ground truth 4.22% /
  4.01 / 4.10); VCTK 3.73% / 3.67 / 3.95.
- Multilingual (paper Table III, 200 utterances per language): English-only model on 7 European languages average
  WER 16.69% against ground truth 6.37%; after vocoder fine-tuning (`multi`) 11.48%. The encoder was not retrained.
- Gaps for us: no velum, no larynx height, no glottal state other than pitch and periodicity; EMA points are flesh
  points, not an area function.
- Licence caution: the inversion is fitted on MNGU0. MNGU0's own terms (registration, "free for research use" per
  the 2011 announcement; https://homepages.inf.ed.ac.uk/korin/site/research/mngu0/) were not read in full. The
  `multi` checkpoint's data includes KSS and JVS, whose licences were not checked. So: use the `en` checkpoint for
  labels in research runs; do not ship SPARC outputs or weights in the browser before that is checked.

Use: map EMA to our articulators by a fitted linear map (TTX/TTY to tipPlace/tipDeg, TBX/TBY and TDX/TDY to
bodyPlace/bodyDeg and the shape modes, ULY-LLY to lipAp, LIX/ULX protrusion to lipLen), then refine by our own
spectral fit. Pitch and periodicity from SPARC can replace the YIN tracker of `ceiling-ref.py`.

ARTI-6 (https://arxiv.org/abs/2509.21447, abstract read): six rtMRI-derived articulatory features *including velum,
tongue root and larynx*, an inversion model (correlation 0.87) and a synthesiser. Code and licence: not checked.
It covers exactly SPARC's gaps; check it before building the EMA map.

### 3.3 Analysis-by-synthesis (our own fit, against either teacher)

The ceiling experiment (control-model doc, part 3) is the method: per-segment search of target offsets against
log-mel distance. With Kokoro as the target, two of its weak points go away: phone times are exact (no aligner),
and the speaker is fixed and synthetic (no recording noise). Cost measured there: about 10 CPU minutes per sentence
(105 CPU minutes for 10 sentences, 200 evaluations per segment). For 1,000+ sentences use the GPU path: the
frequency-domain tract (`src/transfer.js`, WGSL in `src/gpu-fit.js`) gives vowel and constriction targets by
batched search or gradients; the time-domain render checks the result.

Warning from the ceiling experiment: right timing, right pitch and searched targets still left 47-53% WER at that
engine version (now much better). The fit can only reach what the tube can make; re-measure the ceiling with the
current engine before fitting a corpus.

### 3.4 Other articulatory data (labels for checks, not for training first)

| corpus | content | licence | status |
|---|---|---|---|
| MNGU0 | 1 speaker, EMA, MRI subsets | registration, "free for research use" (2011 announcement) | terms not read in full |
| MOCHA-TIMIT, HPRC, USC-TIMIT, USC 75-speaker rtMRI | EMA / rtMRI | | **not checked** (searches gave nothing; distributor pages not reached) |

### 3.5 Piper / VITS (a second neural teacher, many languages)

- Engine: the original https://github.com/rhasspy/piper is MIT (LICENSE.md, Copyright 2022 Michael Hansen) and says
  "Development has moved" to https://github.com/OHF-Voice/piper1-gpl, which is **GPL-3.0-or-later** (COPYING; PyPI
  `piper-tts` 1.9.2 says GPL-3.0-or-later). It embeds eSpeak NG for phonemes.
- Voices: https://huggingface.co/rhasspy/piper-voices (repo tag MIT; 35 language codes in its tags). The project's
  licensing page (`docs/LICENSING.md`) says the project makes no licence grant over voices; each `MODEL_CARD`
  names the licence of that voice's dataset only, not of the voice it was fine-tuned from. Examples read: lessac
  (Blizzard 2013 licence page, not reached), ljspeech (public domain), alba (CC BY 4.0, fine-tuned from hifi_tts_92),
  libritts_r (CC BY 4.0, fine-tuned from lessac), thorsten de_DE (CC0, fine-tuned from a CC0 nl_BE base).
- VITS predicts durations inside the model; an F0 track is not an explicit output (not checked in code). So Piper
  is a teacher of *audio* (for 3.3) and durations, not of F0. Use only voices whose chain of datasets is
  permissive (thorsten, ljspeech-based).

### 3.6 Expressive teachers (for layer 2, eventually)

| model | licence (Hub card) | size | control |
|---|---|---|---|
| Parler-TTS mini v1 | Apache-2.0 | 878M | text description of style ("a fast, angry female voice") |
| Chatterbox (Resemble AI) | MIT | not read | 23 language tags; an emotion "exaggeration" control (from memory, not checked) |
| Orpheus 3B 0.1 ft | Apache-2.0, gated | 3.8B | emotive tags in text (from memory, not checked) |
| Dia 1.6B | Apache-2.0 | 1.6B | dialogue, non-verbal tags (from memory, not checked) |
| CosyVoice2 0.5B | Apache-2.0 | 0.5B | 9 language tags; instruction control (from memory, not checked) |
| F5-TTS | **CC BY-NC 4.0** weights | | not usable for a product |
| StyleTTS 2 | MIT code | | reference-audio style |

Use them as teachers of the *prosody specification*: render a sentence with style X, extract F0, durations,
energy and voice-quality measures (H1-H2, spectral tilt; Rd by inverse filtering), and fit the spec values. The
student never sees their audio.

## 4. Front ends (per language, outside the core)

### 4.1 Options

| tool | what | licence (checked) | notes |
|---|---|---|---|
| CMUdict + `g2p.js` | English, ours | CMUdict BSD-style | now |
| misaki 0.9.4 | Kokoro's G2P: en (gold/silver dictionaries, spaCy), ja (pyopenjtalk), zh, ko, vi | Apache-2.0 (LICENSE, PyPI) | optional eSpeak fallback via `phonemizer-fork` (GPL-3) |
| eSpeak NG | rule G2P and IPA for many languages | **GPL-3.0-or-later** (README, COPYING) | the widest coverage |
| CharsiuG2P | ByT5 G2P, 100 languages, word level | code MIT (LICENSE); model cards carry no licence tag | tiny 8-layer: 29 MB fp32, PER 0.107; small: 1.2 GB, PER 0.089. Data from WikiPron and others (licences per source in its repo) |
| Epitran 1.36.0 | rule G2P, many languages | MIT (LICENSE.txt) | English needs Flite `lex_lookup`; Chinese needs CC-CEDICT |
| PanPhon 0.22.2 | IPA to 24 features | MIT | the core's input features |

### 4.2 eSpeak NG and the GPL

- Run as a separate program (a CLI called by our Python tools at training time, as `frontend-audit.mjs` and the
  harness do now): our code is not linked to it, and its *output* (phone strings, lexicons) is data. The common
  reading of the GPL FAQ ("mere aggregation", communication by pipes and command lines) supports this; the FAQ page
  (gnu.org) was not reachable from this container, so this is not checked here and is not legal advice.
- Linked or compiled into our page (eSpeak NG compiled to WebAssembly): the page then distributes GPL code, with
  GPL duties for at least that component. The npm package `phonemizer` 1.2.1 (https://github.com/xenova/phonemizer.js)
  is labelled Apache-2.0 but describes itself as "text to phones converter using eSpeak NG" and is 2.7 MB unpacked:
  the label does not match the eSpeak NG licence. `kokoro-js` depends on it. Do not ship it in a Geckopeach page
  without the owner's decision.
- Recommendation: use eSpeak NG offline only, to build per-language lexicons and to train a small G2P of our own
  (MIT/Apache data where possible, eSpeak output as the teacher); ship lexicon + small G2P in the browser.

## 5. The prosody specification (the interface between the layers)

Design goals: any producer (LLM, classifier, SSML author, a person in a story file) can write it; the core reads it
with no language knowledge; every field has a physical meaning in the engine; missing fields fall back to the
rules. JSON, inline `@vocab` only if it ever becomes JSON-LD (repo rule).

```json
{
  "gps": 0,
  "lang": "en-US",
  "voice": "man",
  "utterance": {
    "tempo": 1.0,            "f0Base": 0,      "f0Range": 1.0,
    "effort": 0,             "Rd": 0,          "breath": 0,
    "creak": 0,              "tremor": 0,      "affect": [{"label": "fear", "v": 0.6}]
  },
  "phrases": [
    { "span": [0, 7], "type": "statement", "boundary": "L%", "pauseAfterMs": 250,
      "declination": 1.0, "tempo": 1.0, "f0Range": 1.0, "effort": 0, "Rd": 0, "creakFinal": 0 }
  ],
  "syllables": [
    { "i": 3, "prominence": 1.0, "accent": "rise-fall", "f0": [[0.2, 2.0], [0.7, 4.5]],
      "dur": 1.2, "effort": 2, "Rd": -0.1, "breath": 0 }
  ]
}
```

| field | unit | engine meaning (now) |
|---|---|---|
| `tempo` | factor, > 1 faster | divides `DUR` and pause lengths in the planner |
| `f0Base` | semitones re the voice's `f0` | shifts every pitch target |
| `f0Range` | factor on excursions | scales accent and boundary excursions round the declination line |
| `f0` (syllable) | list of [position 0..1 in the syllable, semitones re phrase baseline] | pitch events at those times; overrides the rule accent |
| `accent` | `none`, `rise`, `fall`, `rise-fall`, `fall-rise`, `high`, `low` | a shape; the core turns it into `f0` points. Language-neutral names, mapped from ToBI or tone by the front end |
| `boundary` | `L%`, `H%`, `M%` (level), `none` | phrase-final pitch movement |
| `prominence` | 0..1 | today's stress/effort rule input (`effort` in dB re an accented syllable) |
| `dur` | factor | syllable duration factor |
| `effort` | dB | the planner's per-syllable effort (lung share `effortLung`, Rd share `effortRd`) |
| `Rd` | offset on the voice's Rd | LF shape: lower = tenser, brighter; higher = laxer, breathier |
| `breath` | 0..1 | aspiration noise and glottal abduction (`aspiration`, `abduct`) |
| `creak`, `creakFinal` | 0..1 | **not in the engine yet**: needs irregular low-rate pulses (engine work) |
| `tremor` | 0..1 | vibratoDepth/vibratoHz at 4-7 Hz plus jitter; jitter is per voice today |
| `pauseAfterMs` | ms | a pause event |
| `affect` | label + intensity | optional; only a *renderer* (section 6) reads it, and writes the numeric fields |

Rules: numeric fields win over `affect`; `affect` never reaches the core. Syllable indices come from the front end's
syllabification, so the producer needs the syllable list: the front end returns it (`/syllables` step) before the
expressive layer runs. SSML maps directly (`<prosody rate pitch range volume contour>`, `<emphasis>`, `<break>`);
the SSML 1.1 text was not re-read here.

## 6. The expressive layer

### 6.1 Now: a hand-written affect renderer

A table from affect labels to spec deltas, built from the literature, behind the same interface. Evidence read
(via PubMed full text): Yanushevskaya, Gobl and Ní Chasaide 2013, "Voice quality in affect cueing: does loudness
matter?" (Frontiers in Psychology 4:335, https://doi.org/10.3389/fpsyg.2013.00335). Their stimuli are LF-model
resyntheses (KLSYN88a) in modal, whispery, breathy, lax-creaky, tense and harsh voice, from Gobl and Ní Chasaide
2003 (Speech Communication 40:189-212). Findings quoted from the conclusion: loudness "when combined with tense or
modal voice quality ... can enhance the signaling of high activation states, such as formal, indignant,
interested, stressed, happy"; for "low activation states, such as apologetic, bored, intimate, relaxed, sad ...
specific voice qualities are essential ... and lax-creaky voice emerges as a particularly potent quality whose
loudness level seems to matter little"; raising the loudness of breathy or whispery voice, or lowering that of
tense voice, weakens their effect.

First table (values to tune by listening; direction from the study, sizes are guesses):

| affect | Rd | effort dB | breath | creak | f0Base st | f0Range | tempo |
|---|---|---|---|---|---|---|---|
| neutral | 0 | 0 | 0 | 0 | 0 | 1.0 | 1.0 |
| stressed / angry (high activation) | -0.2 (tense) | +4 | 0 | 0 | +2 | 1.4 | 1.1 |
| happy / interested | -0.1 | +2 | 0 | 0 | +3 | 1.5 | 1.05 |
| sad / bored | +0.3 (lax) | -4 | 0.2 | 0.5 | -2 | 0.6 | 0.85 |
| intimate / relaxed | +0.4 | -6 | 0.5 | 0.3 | -1 | 0.8 | 0.9 |
| fear | +0.2 | 0 | 0.3 | 0 | +4 | 1.2 | 1.15, plus tremor 0.3 |
| sarcasm | per-syllable: exaggerated rise-fall on the target word, f0Range 1.6 there, `dur` 1.3 | | | | | | |

Sarcasm, irony and focus are not a voice setting but a *placement*: which word, which contour. That is why the
spec has per-syllable fields: the expressive layer decides the word, the core makes the contour.

### 6.2 Next: a small classifier or a prompted LLM

A text model that outputs the spec JSON. Two cheap starts: (a) an instruction-tuned LLM prompted with the syllable
list and the spec schema (no training; any model, the owner chooses; licence per model); (b) a small tagger that
predicts focus word, phrase type and one affect label, and the 6.1 table renders it. Both are outside the browser
budget of the core and can run on a server or not at all: the spec is optional.

### 6.3 Eventually: a trained expressive layer

Training pairs (text, spec) come from expressive speech: extract the spec from audio (F0, durations, energy, Rd by
inverse filtering) and pair it with the text and the label. LoRA fits here: a LoRA on a small LLM whose output is
the spec JSON.

Emotional speech datasets (licences checked where marked):

| dataset | content | licence | checked where |
|---|---|---|---|
| CREMA-D | 7,442 clips, 91 actors, 6 emotions x levels, 12 sentences, rated | **ODbL** (database) + DbCL (contents) | README and LICENSE.txt, github.com/CheyneyComputerScience/CREMA-D |
| RAVDESS | 24 actors, 8 emotions, speech and song | CC BY-NC-SA 4.0 | Hub mirror `narad/ravdess` tag (original Zenodo page not read) |
| EmoV-DB | 4-5 speakers, 5 emotions, nonverbals | **non-commercial** only; commercial use by contact | LICENSE.md, github.com/numediart/EmoV-DB |
| ESD | 10 English + 10 Mandarin speakers, 5 emotions | **research only**, signed licence by email | README, github.com/HLTSingapore/Emotional-Speech-Data |
| Expresso | 4 speakers, 40 h, 8 read styles, 26 improvised | CC BY-NC 4.0 | Hub `ylacombe/expresso` tag |
| MSP-Podcast | natural emotional podcast speech | academic licence by request (from memory) | **not checked** |

Only CREMA-D is open for any use; it is acted, US English, 12 sentences. For a product, the spec extractor (not
the audio) is what we keep; whether a spec model trained on NC data is itself NC is a legal question for the owner.

## 7. Training loop: what runs where

| step | where | cost |
|---|---|---|
| G2P lexicons from eSpeak NG / misaki | this 4-core container | minutes per language |
| Kokoro predictors (durations, F0, N) for a corpus | container, onnxruntime CPU, int8 | about 2-7 s per sentence with the decoder; less without |
| SPARC labels (`en`) on real speech | container is possible (torch from PyPI; download.pytorch.org is blocked here per the skill) or a GPU job | WavLM-large forward per utterance |
| analysis-by-synthesis fit, 10-100 sentences | container, `ceiling.mjs`-style search, `nice` | ~10 CPU min per sentence |
| analysis-by-synthesis fit, 1,000+ sentences, several languages | GPU job: WebGPU/WGSL fit (Dawn) or a PyTorch port of `transfer.js` | about 1 GPU-day per 1,000 sentences (control-model doc estimate) |
| student training (1-3M parameters) | container for small runs; GPU job for multilingual | minutes to hours |
| evaluation | container: `geckopeach/harness` (judges + UTMOS22), sharded; AWS Batch/GitHub template exists in `harness/ci/` | ~20-40 CPU min per 30-sentence x 2-voice x 4-judge run |

## 8. The browser student

- Architecture: FastSpeech 2-style non-autoregressive model, small: feature embedding (PanPhon 24 + extras) ->
  4 convolution/transformer blocks of width 128-192 -> variance adaptor (duration, F0, effort predictors, which the
  spec can override) -> length regulator to 100 Hz -> 2 convolution blocks -> 32 control tracks. FastSpeech 2 code
  (ming024) is MIT; Matcha-TTS code is MIT (flow-matching decoder, 18.2M parameters in its paper; FastSpeech 2 there
  41.2M, VITS 36.3M). We need neither's mel decoder: our output is 32 slow tracks, not an 80-band spectrogram, so the
  model can be one to two orders smaller.
- Size target: 1-3M parameters, **1-3 MB int8**. Latency target: under 50 ms per sentence in WASM on a phone CPU;
  the tube render stays the cost (it is real time in the worklet now).
- Runtime: onnxruntime-web 1.31.1 (npm, MIT; export paths `./wasm`, `./webgpu`, `./webgl`; 150 MB unpacked for all
  variants, the WASM file alone is smaller). Or plain JS for a model this small (the control-model doc's option),
  which avoids a runtime. sherpa-onnx (Apache-2.0) is an alternative with WebAssembly builds and Piper/Matcha TTS demos.
- Not in the browser: the expressive layer (optional, server or author), SPARC, Kokoro, the fit.

## 9. First experiment: prosody transfer from Kokoro to Geckopeach (spelled out)

Question: is the "computery" impression partly prosody (durations, pitch, loudness contour)? The ceiling
experiment found that *recorded* timing and pitch did little for WER; it did not measure naturalness. UTMOS22 is now
in the harness.

1. **Phones**: for each of the 30 held-out sentences (`harness/sentences.py` HELDOUT + HELDOUT2), take OUR phones
   from `g2p.js` (CMUdict) and convert ARPAbet to misaki symbols with a fixed table (AA ɑ, AE æ, AH ʌ/ə by stress,
   AO ɔ, AW W, AY I, EH ɛ, ER ɜɹ/əɹ, EY A, IH ɪ, IY i, OW O, OY Y, UH ʊ, UW u, CH ʧ, JH ʤ, DH ð, TH θ, SH ʃ, ZH ʒ,
   NG ŋ, R ɹ, Y j, HH h; stress `ˈ`/`ˌ` before the vowel; a space between words; the sentence punctuation). So
   Kokoro speaks *our* phone sequence and every Kokoro token maps to one of our segments.
2. **Kokoro**: new tool `geckopeach/tools/kokoro-prosody.py` (onnxruntime, the int8 ONNX with the three extra
   outputs of 3.1; voice `am_michael` for the man, `af_bella` for the woman; style row = token count). Output per
   sentence: per-token durations (x 25 ms), F0 (80 Hz), N (80 Hz). Stress-mark tokens add their duration to the
   next vowel; space tokens add to the word-final phone unless N shows a pause; the first and last tokens are the
   lead-in and tail silence.
3. **Conditions**, all with the man voice, engine on master, knobs `{}`:
   - A: rules (`plan()` unchanged);
   - Kt: A with every event moved to Kokoro's segment times (the piecewise-linear map of `ceiling.mjs` condition Bt);
   - Ktf: Kt with the pitch events replaced by Kokoro F0 every 10 ms, shifted to the voice by the median ratio in
     semitones (shape kept, level the voice's own);
   - Ktfe: Ktf plus per-syllable effort from N (mean N over the nucleus, minus the sentence's top-3 mean, in dB,
     clamped to the planner's effort range).
   Then the same four for the woman voice.
4. **Score**: `geckopeach/harness` judges parakeet-tdt, whisper-small, moonshine-base, hubert-large on augments
   clean and phone (seed = sentence index), and `mos.get('utmos22')` on clean. Paired bootstrap over the 30
   sentences for each difference against A.
5. **Listen**: two A/B pairs per voice (A against Ktfe) on the bench page, labels hidden as for `bench/ab/`.
6. **Decide**:
   - If Ktf or Ktfe raises UTMOS22 by 0.15 or more with no judge-mean WER loss over 2 points: prosody is part of
     "computery". Next: train the student's variance adaptor (durations, F0, effort) on Kokoro outputs for a few
     thousand sentences (any text; no audio needed), English first, then misaki's other languages.
   - If UTMOS22 moves less than 0.1: prosody is not the main cause; spend the effort on the source and spectrum
     (voice quality, spectral balance) and run the articulation fit (3.3) against Kokoro audio.
7. **Cost**: about 1 hour to write the tool and the condition renders (`ceiling.mjs` already has the time warp and
   the 10 ms pitch events); compute: Kokoro 30 sentences x 2 voices, about 7 minutes (7 s per sentence measured with the decoder); renders 2 minutes; judges and
   UTMOS about 30 CPU minutes at `nice 10`.

Free extra: score the old ceiling conditions A, Bt, B (recorded bdl prosody) with UTMOS22 too: it says whether real
prosody helps naturalness when Kokoro's does not.

### 9.1 Results (2026-12-16)

Run on master 7937b9e1 (after ecb614bb, the 16 adopted man knobs), the 30 held-out sentences, man and woman. Tools:
`geckopeach/tools/kokoro-prosody.py` (Kokoro int8 ONNX, our CMUdict phones as misaki symbols; durations, F0 and N
read from three intermediate tensors), `geckopeach/tools/prosody-transfer.mjs` (renders a condition through `plan()`'s
new optional `opts.prosody`; without it the plan is the rules, byte for byte: same SHA-256 of four renders as
origin/master, and `tools/check.mjs` passes), `geckopeach/tools/prosody-score.py` (judges and table). The time warp
of 3.3 (Kt) was not used: the teacher durations go straight into the planner's segments, so every gesture is re-planned
on them. Conditions: A rules; D teacher durations, pauses and phrase breaks; F teacher F0 contour (shape kept, voiced
median moved to the rule contour's median); E teacher effort per vowel (scaled per voice so its mean equals the rule
mean); DF, DFE combinations; V teacher durations for vowels only; H F at half excursion; VF.
Scores, transcripts and the table: `geckopeach/research/prosody-20261216/` (`table.txt`, `table.json`, `scores-*.json`).

Judge-mean WER (Parakeet, Whisper small.en, Moonshine base, HuBERT large; clean and tel, seed = sentence index) and
UTMOS22 (clean); difference to A with a paired bootstrap SE over sentences (2000 draws):

| cond | man WER clean | man WER tel | man UTMOS | woman WER clean | woman WER tel | woman UTMOS |
|---|---|---|---|---|---|---|
| A rules | 20.6% | 26.7% | 3.42 | 23.6% | 30.7% | 3.00 |
| D durations | +14.6 ± 3.5 | +17.5 ± 4.0 | -0.27 ± 0.03 | +20.2 ± 4.2 | +24.1 ± 3.6 | -0.36 ± 0.04 |
| F pitch | +3.7 ± 1.7 | +0.7 ± 1.5 | -0.01 ± 0.03 | +3.5 ± 1.4 | +2.4 ± 2.6 | -0.24 ± 0.03 |
| E effort | -1.0 ± 0.9 | -3.1 ± 1.0 | +0.05 ± 0.01 | +0.1 ± 0.8 | +0.4 ± 1.2 | +0.02 ± 0.02 |
| DFE all | +20.2 ± 3.6 | +23.5 ± 4.4 | -0.27 ± 0.05 | +28.5 ± 3.5 | +32.5 ± 3.9 | -0.53 ± 0.04 |
| DF | - | - | -0.33 ± 0.04 | - | - | -0.59 ± 0.04 |
| V vowel durations | - | - | -0.11 ± 0.03 | - | - | -0.13 ± 0.04 |
| VF | - | - | -0.14 ± 0.03 | - | - | -0.40 ± 0.04 |
| H pitch, half range | - | - | -0.05 ± 0.02 | - | - | -0.26 ± 0.03 |
| Kokoro itself | Parakeet 1/3, Moonshine 4/6 | | 4.20 | Parakeet 1/3, Moonshine 4/5 | | 4.13 |

("-": not scored by all four judges; Parakeet and Moonshine per condition are in `table.txt`.)

Decision (rule 6 of section 9): no condition raises UTMOS22 by 0.15; the best (E, man) is +0.05 ± 0.01, with a small WER
gain on tel (-3.1 ± 1.0). So prosody, as Kokoro gives it, is not the main cause of "computery"; Kokoro itself is
+0.8 (man) and +1.1 (woman) above the rules with the same words. Next: the source and the spectrum (voice quality,
spectral balance) and the articulation fit (3.3) against Kokoro audio, not a learned variance adaptor yet.

What failed and why:
- Durations: a quarter of Kokoro's consonant durations are one 25 ms frame; their correlation with the rule durations is
  0.1. The engine's consonant gestures (closures, VOT, frication) are tuned for the rule durations; Kokoro's vowel
  durations alone (V) still cost 0.11 to 0.13 UTMOS. A duration teacher needs finer frames or consonant floors.
- Pitch: the man gained +0.08 ± 0.02 UTMOS from F on the engine before ecb614bb (the pre-rebase run, not kept); on
  the current engine -0.01 ± 0.03, so that gain is gone with the new man knobs. The woman loses 0.24 in both runs: the
  af_bella contour moved to her register gives larger excursions than her rule contour; half range (H) does not fix it.
- Effort: the teacher's syllable efforts, scaled to the rule mean, change little (scale 0.15 man, 0.11 woman: the
  teacher's vowel-energy range is wide).

Listening: four A/B sets on the hub, "Prosody from a neural teacher"
(https://danbri.github.io/glitchcan-minigam/geckopeach/#prosody), clips in `geckopeach/bench/prosody/` (rules,
Kokoro prosody, Kokoro itself; 24 kHz mono 48 kb/s mp3).

## 10. Evaluation plan (every stage)

- Intelligibility: corpus WER over the four harness judges (two LM-heavy, two CTC/non-LM), augments clean, phone,
  reverb:0.5, pink:15, stretch:1.1; report judge means; a gain only on the LM judges is context, not segments.
- Naturalness: UTMOS22 (guard or objective, `naturalness` config in the harness); DNSMOS only as a noise guard.
- Prosody fit: F0 RMSE in semitones and duration correlation against the teacher, on held-out text.
- Articulation fit: log-mel distance to the teacher audio (DTW and direct), as in the ceiling experiment.
- Languages: per language, WER with a multilingual judge (Whisper small multilingual or Parakeet multilingual: not
  checked which are in the harness), and a native listener before any claim.
- Affect (eventually): a speech-emotion classifier as a judge (none checked yet) plus forced-choice listening tests
  with the CREMA-D label set.
- Engine safety: `node geckopeach/tools/check.mjs` and the harness safety gate on every candidate.

## 11. Risks

- **The tube limits everything.** A teacher cannot give the tube sounds it cannot make (section 3.3 warning).
  Measure the ceiling again before a corpus fit.
- **Reward hacking.** Optimising on one judge or on UTMOS22 alone fits the judge. Keep four ASR judges plus UTMOS22
  plus listening.
- **Teacher artefacts.** Kokoro's prosody is one style per voice and partly learned from closed TTS output; its
  non-English voices are thin. Distil from several teachers or several voices; check per language.
- **Licences.** eSpeak NG (GPL) in the browser; Piper voices' upstream datasets; MNGU0 behind SPARC; NC emotional
  data. Decisions for the owner, recorded per artefact.
- **Language neutrality is a claim to test.** Feature input helps, but timing and intonation rules differ by
  language; the spec carries them, so the producer of the spec (front end or expressive layer) holds the language
  knowledge. Test on a held-out language before claiming neutrality.
- **Interface drift.** The spec must stay small and physical; every field must have an engine meaning (section 5)
  or be marked not implemented.

## 12. Staged plan

| stage | when | work | done when |
|---|---|---|---|
| S0 | now | experiment of section 9; UTMOS22 on the old ceiling conditions | numbers in this doc |
| S1 | now | prosody spec v0: parser, defaults from the rules, `affect` renderer table 6.1, `<prosody>`-style tags from story files | the engine renders a spec; listening check of 3 affects |
| S2 | next | engine: per-event jitter/shimmer, creak (low-rate irregular pulses), tremor | check.mjs; the 6.1 low-activation rows audible |
| S3 | next | student v1: variance adaptor only (durations, F0, effort) from Kokoro, English; in the browser at 1 MB | judge means not worse, UTMOS22 better than rules |
| S4 | next | articulation fit against Kokoro audio for 100-300 sentences (container), SPARC `en` as initialiser; segment-residual student | WER and UTMOS22 both better than S3 |
| S5 | eventually | multilingual: misaki/eSpeak lexicons, PanPhon input, Kokoro's 8 languages, GPU fit | per-language WER near eSpeak NG |
| S6 | eventually | expressive layer: LLM-prompted spec, then a LoRA-trained spec writer from expressive data | forced-choice affect tests above chance |

## 13. Checked / not checked

Checked 2026-12-15 (primary sources):
- Kokoro-82M card, VOICES.md, config.json (Hub); `kokoro/model.py`, `modules.py`, LICENSE (raw GitHub); ONNX graph
  (inputs `input_ids`, `style` [1,256], `speed`; output `waveform`) and the probe of section 3.1 run here.
- misaki README and LICENSE (Apache-2.0); PyPI misaki 0.9.4 and kokoro 0.9.4 Apache-2.0.
- SPARC README (outputs, checkpoints), Hub card MIT and file list, PyPI MIT, arXiv HTML (method, Tables II and III).
- ARTI-6 abstract (arXiv 2509.21447).
- Piper: rhasspy/piper LICENSE.md (MIT), piper1-gpl COPYING and docs/LICENSING.md, PyPI piper-tts GPL-3.0-or-later,
  five voice MODEL_CARDs.
- sherpa-onnx LICENSE (Apache-2.0) and README (WebAssembly; Piper and Matcha WASM TTS demos).
- eSpeak NG README and COPYING (GPL-3.0-or-later); npm `phonemizer` 1.2.1 (Apache-2.0 label, eSpeak NG based) and
  `kokoro-js` 1.2.1 (Apache-2.0, depends on `phonemizer`).
- CharsiuG2P README and LICENSE (MIT), Hub file sizes; Epitran LICENSE.txt and PyPI (MIT); PanPhon LICENSE.txt,
  PyPI (MIT), feature header.
- StyleTTS 2, Matcha-TTS, FastSpeech 2 (ming024) LICENSE files: MIT; Matcha paper table (parameters); FastSpeech 2
  and StyleTTS 2 abstracts.
- onnxruntime-web 1.31.1 on npm (MIT, exports).
- Hub cards: Parler-TTS mini v1, Chatterbox, Orpheus, CosyVoice2, F5-TTS, Dia (licences and sizes as in 3.6).
- CREMA-D README and LICENSE.txt; EmoV-DB LICENSE.md; ESD README; Expresso and RAVDESS licence tags on Hub mirrors.
- Yanushevskaya, Gobl, Ní Chasaide 2013 full text (PubMed Central PMC3684800, doi 10.3389/fpsyg.2013.00335).

Not checked (could not reach, or not read):
- github.com and api.github.com pages (HTTP 403 from the proxy); raw.githubusercontent.com worked and was used.
- gnu.org (GPL FAQ), cstr.ed.ac.uk (Blizzard 2013 lessac licence), frontiersin.org, pmc.ncbi.nlm.nih.gov
  directly, export.arxiv.org: blocked by the session's network settings.
- MNGU0 full licence text; MOCHA-TIMIT, HPRC, USC-TIMIT, USC rtMRI licences; KSS and JVS licences (inside SPARC
  `multi`); MSP-Podcast terms; RAVDESS on Zenodo (only a Hub mirror tag).
- Gobl and Ní Chasaide 2003 itself (only its summary in the 2013 paper).
- ARTI-6 code and licence; Chatterbox, Orpheus, Dia, CosyVoice2 control features (stated from memory).
- CharsiuG2P model weights' licence (no tag on the Hub cards); eSpeak NG language count.
- Whether VITS/Piper ONNX exposes F0; Kokoro predictor-only speed; Kokoro on the woman voice.
- SSML 1.1 text.
- Which multilingual ASR judges the harness has.

## 14. For later: speech and the muscle-driven bodies in lucidleangoose/

Owner, 2026-12-21, verbatim: "I think there may be parallels to explore later with biomechanically driven muscle-net dolls
and semi-autonomous action in virtual worlds, explored nearby in licidleangoose/" (lucidleangoose/). Nothing here is built
or tested. Do not start it before the larger plan of 2026-12-21 has results.

The two projects solve the same kind of problem: a goal, more actuators than the goal needs, bodies with mass and limited
force, and a result that others see or hear. The whole-body control there is described in
https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/skills/whole-body/SKILL.md

| topic | in lucidleangoose/ | possible use in Geckopeach |
|---|---|---|
| Goals, not curves | `whole-body.js` takes holds and reaches with a time | give a sound a goal and a time at which to reach it; now the planner starts a movement and the articulator arrives when it can |
| Redundant actuators | limb inverse kinematics, shared load | the jaw, tongue and lips share one closure; a blocked jaw or a fast phrase then changes the movement, not the sound |
| Force limits | muscle strength, effort | slower or reduced movements in tired, quiet or relaxed speech |
| Search over few parameters | the running policy, matched tests, switching off one muscle | the same test style for all knobs together |

Use in the other direction, for characters in a world:
- **Breath.** One lung model for body and voice: a climbing or running character has shorter phrases and a changed voice.
- **Face.** The articulator state (jaw, lip opening, tongue tip) can move the character's mouth directly, with no separate
  lip-sync data. This is the cheapest first test: `Engine.art` already holds the state for each 32-sample block.
- **Action.** The character's intent chooses what to say and how (section 6, the expressive layer).

Limit: a muscle model of the tongue does not by itself make the sound better. It helps only if it gives better movements
over time than the present second-order rule, and that can be tested first without muscles.

