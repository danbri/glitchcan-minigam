# Geckopeach: spectrum, bandwidths and tube losses (2026-12-16)

Goal: make the voice sound less "computery" (naturalness), with no loss of intelligibility. Leads from the voice-source
work (docs/geckopeach-source-20261216.md): the man's voiced frames are about 11 dB under CMU ARCTIC bdl at 3-4 kHz, and
the spectral dynamics (formant bandwidths and transitions over time) had not been compared with real speech.

Live: https://danbri.github.io/glitchcan-minigam/geckopeach/#spectrum
Data and scratch tools: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/spectrum-20261216

## Result

Adopted: a **section-dependent boundary-layer loss** in the tube (`ACOUSTIC.viscous` 0.003, `src/tract-core.js`) with the
flat per-step loss reduced from 0.998 to 0.999. Vowels retrained (`train-vowels.mjs`). 30 held-out Harvard sentences
(harness HELDOUT + HELDOUT2), master 120232ef against the same engine with the change. UTMOS22 is the primary judge;
WER is the mean of four judges (Parakeet-TDT, Whisper small.en, Moonshine base, HuBERT large), clean and telephone band.
Differences are paired over sentences, bootstrap SE (2000 draws).

| voice | UTMOS22 before / after (d +- SE) | DNSMOS SIG d / OVRL d | WER clean before / after (d +- SE) | WER tel before / after (d +- SE) |
|---|---|---|---|---|
| man | 3.50 / 3.59 (+0.09 +- 0.02) | +0.00 +- 0.00 / -0.00 +- 0.01 | 21.1 / 20.5% (-0.6 +- 1.0) | 25.0 / 23.8% (-1.1 +- 1.4) |
| woman | 3.23 / 3.35 (+0.13 +- 0.01) | -0.00 +- 0.01 / -0.00 +- 0.01 | 23.2 / 24.1% (+0.9 +- 0.9) | 27.1 / 26.5% (-0.6 +- 1.0) |

Four-judge rule, each judge x condition (WER points, after minus before, +- SE); no cell is worse by more than 2 SE:

| voice | Parakeet clean / tel | Whisper clean / tel | Moonshine clean / tel | HuBERT clean / tel |
|---|---|---|---|---|
| man | -1.3 +- 1.0 / -2.5 +- 2.5 | -3.6 +- 2.7 / +0.7 +- 2.9 | +1.8 +- 2.3 / +0.0 +- 1.5 | +0.7 +- 1.9 / -2.8 +- 2.3 |
| woman | +3.1 +- 1.9 / -0.2 +- 1.7 | +0.0 +- 2.0 / +0.9 +- 1.7 | -0.5 +- 1.5 / -3.0 +- 2.0 | +0.9 +- 1.6 / -0.3 +- 1.3 |

check.mjs: 22 checks pass (crest 13.1 / 14.1 dB man / woman; speed 8.9% of one core per voice, measured under load from
other jobs). gpu-check.mjs on Node Dawn (lavapipe): GPU against CPU over 512 random shapes, max |dF| 0.03 Hz.
Gap to Kokoro (UTMOS22 4.20 / 4.13): the man closes 13% of it, the woman 14%.

## What changed

The tube had one loss for every section: each wave lost 0.2% per step whatever the area. Real boundary-layer losses
(viscosity and heat conduction at the walls) go as the perimeter over the area, so per cm as 1/r: a narrow section
(the larynx tube at 0.26-0.44 cm^2, a constriction) loses several times more than the wide oral cavity. Now
`sectionLoss(A, fs)` = `loss` x exp(-`viscous` x dx / r), r = sqrt(A / pi), floored at `viscousMinR` 0.05 cm. The
smooth-tube value near 1.5 kHz is about 1.1e-3 (Flanagan 1972, 3.2, from summaries); 0.003 is about 3 times that,
which is in the direction of the extra loss of a real tract (wet, rough walls). The loss is frequency independent
inside each section, so it adds no delay and the closed form (`transfer.js`) stays exact: the time-domain Tract equals
it with a spread of 0.0000 dB (man AA, IY, UW; `research/spectrum-20261216/tools/eq.mjs`). The Tract interpolates the
per-section loss over each block, as it does the junctions. The WGSL copy in `gpu-fit.js` (`gsec`) matches.
With `viscous` 0 the engine is the old engine.

## Screens (UTMOS22 d against master 120232ef, man / woman)

| change | man | woman |
|---|---|---|
| flat loss 0.997 / 0.996 (no viscous) | +0.00 / -0.09 | +0.04 / +0.00 |
| viscous 0.0011 (smooth-tube value), loss 0.998 | +0.05 | +0.08 |
| viscous 0.003, loss 0.998 / 0.9985 / 0.999 / 0.9995 | +0.00 / +0.06 / **+0.09** / +0.10 | +0.10 / +0.12 / **+0.13** / +0.12 |
| viscous 0.002 / 0.0025, loss 0.9985 / 0.999 | +0.08 / +0.10 | +0.11 / +0.11 |
| viscous 0.004, loss 0.9985 / 0.999 | +0.01 / +0.06 | +0.11 / +0.13 |
| viscous 0.006, loss 0.998 | -0.22 | -0.01 |
| larynx tube 15% / 17% of the tract (no viscous) | -0.01 / -0.01 | +0.02 / +0.01 |
| piriform branch 0.115 of the tract (zero 4.8 kHz) | -0.02 | -0.09 |
| larynx 17% + piriform 0.115 | -0.04 | -0.04 |

On top of the adopted loss (d against it): larynx 15% / 17% -0.03 / -0.04 (man), +0.02 / +0.01 (woman); larynx 17% +
piriform 0.115 -0.11 / -0.04. Articulator dynamics (VOICE_KNOBS): `vowelSpeed` 0.8 +0.02 +- 0.01 / +0.04 +- 0.02,
1.0 +0.01 / +0.04, 2.0 -0.05 / -0.06; `visc` 1.5 -0.01 / -0.02; `viscAt` 0.2 -0.00 / -0.00; man `openR` 0.2 (source-tract
interaction) -0.01. None over 2 SE: not taken. The plateau of the loss screens (+0.09 to +0.10 man, +0.11 to +0.13
woman over a wide range) is the reason to trust the result more than one screen.

## Lead 1: the man's 3-4 kHz (cause measured, not fixed)

Vowel-frame long-term spectrum (middle 60% of each vowel, dB re 0-8 kHz, 16 kHz), 80 CMU ARCTIC sentences, engine renders
of the same texts (`tools/spec.py`, `fine.py`):

| band (kHz) | 2-2.5 | 2.5-3 | 3-3.5 | 3.5-4 | 4-5 | 5-6 | 6-8 |
|---|---|---|---|---|---|---|---|
| bdl | -17.9 | -15.1 | -15.3 | -17.2 | -27.0 | -33.8 | -35.1 |
| man before | -21.4 | -22.8 | -33.4 | -30.2 | -29.6 | -39.6 | -40.9 |
| man after | -21.2 | -22.7 | -33.2 | -30.1 | -29.8 | -39.4 | -40.8 |
| slt | -22.2 | -23.3 | -23.5 | -29.4 | -28.6 | -30.6 | -38.4 |
| woman before | -16.8 | -17.2 | -19.9 | -27.6 | -21.8 | -21.8 | -29.3 |

So the man is 18 dB low at 3-3.5 kHz and 13 dB at 3.5-4 kHz; the woman is 7-9 dB too strong at 4-6 kHz. Cause, from
the closed-form transfer of every trained man vowel (`tools/pk.mjs`): (1) the larynx tube (13% of the tract, 2.05 cm,
0.26-0.44 cm^2) is a quarter-wave resonator at 4.5-4.9 kHz, and it is the strongest peak above F3 in every vowel
(AH: F3 2550 Hz at -3 dB, 4590 Hz at +6 dB); (2) the piriform branch (6 sections, 2.2 cm) puts a fixed zero at
4.0 kHz; (3) between F3 (about 2.5 kHz) and F4 (3.65-3.96 kHz) the valley is 15-20 dB deep. bdl instead has one broad
hump at 3.1-3.5 kHz (F4 with the laryngeal cavity resonance) and falls evenly above it. In the woman (13.6 cm) the same
larynx tube rings at about 5.3 kHz: that is her 4-6 kHz excess. Not the source: the hump is missing in the tract
transfer alone. Not the section count: 43 sections at 48 kHz.

A longer larynx tube (17%, 2.7 cm) moves that resonance to 3.33 kHz, where bdl's hump is, and raises the 3-3.5 kHz band
by 6 dB, but it deepens the piriform zero just above (3.5-4 kHz -38 dB); with a shorter piriform branch too, 3-4 kHz
comes within 5-14 dB of bdl. UTMOS22 rated every one of these the same or worse (table above). With the source work's
finding (an EQ onto bdl's long-term spectrum: -0.04), the static 3-4 kHz level is not what UTMOS22 hears as synthetic.
The geometry is kept as it was; the measurements stay here for a listening test.

## Lead 2: bandwidths and dynamics (measured)

Praat Burg bandwidths at 20-80% of stressed vowels (5 formants to 5000 Hz man, 5500 woman; `tools/dyn.py`), and the
standard deviation of log bandwidth over the vowel:

| source | B1 / B2 / B3 (Hz) | SD log B1 / B2 / B3 |
|---|---|---|
| bdl | 71 / 150 / 231 | 0.26 / 0.29 / 0.29 |
| man before | 62 / 105 / 188 | 0.24 / 0.17 / 0.18 |
| man after | 70 / 115 / 191 | 0.20 / 0.13 / 0.17 |
| slt | 116 / 196 / 292 | 0.19 / 0.32 / 0.35 |
| woman before | 82 / 133 / 163 | 0.30 / 0.16 / 0.16 |
| woman after | 89 / 139 / 164 | 0.27 / 0.15 / 0.15 |

So the engine's B2 and B3 are narrower and steadier than the speakers'. Formant movement inside stressed vowels
(`tools/trans.py`, same tokens, mean |F2 - F2 at mid-vowel| over 10-90%): bdl 71-120 Hz by context, engine 40-79 Hz
(the engine's vowels are also about twice as long); velar and palatal offsets: bdl F2 +108 / +134 Hz at 90%, engine
-6 / +30 (the missing velar pinch, a consonant gesture: left to the consonant work).

But the judge does not reward wider or moving bandwidths as such. WORLD analysis-resynthesis of 20 clips per voice
(`tools/wdiag.py`; UTMOS22 of the resynthesis itself: bdl 3.72, slt 3.89, man 3.10, woman 2.70): smoothing the envelope
across frequency (wider peaks) lowered every voice (bdl -0.25, slt -0.14, man -0.21, woman -0.06); sharpening the peaks
raised real speech (+0.04 / +0.09) and lowered the engine (-0.03 / -0.04); smoothing or sharpening the envelope in time
lowered every voice. No envelope-only edit raised the engine. The adopted loss changes the bandwidths only a little
(B1 +8 Hz man, +7 Hz woman; B2 +10 / +6 Hz) and in a way that depends on the vowel and the moment (narrow sections lose
more), which a static envelope edit cannot copy; why UTMOS22 rewards it is not known.

## Tools and how to repeat

All scratch tools are in `geckopeach/research/spectrum-20261216/tools/` (paths inside them point at the scratchpad;
edit before use). A variant is a copy of `geckopeach/{src,data,tools}` with sed edits, retrained and rendered:

    tools/mkvar.sh NAME '<sed for tract-core.js>' '<sed for articulators.js>'   # copy, edit, train-vowels.mjs (1.6 min)
    tools/runvar.sh NAME                       # 80 ARCTIC sentences man+woman (vowel-render.mjs), 30 Harvard (source-ab.mjs), LTAS
    nice -n 10 python3 -I geckopeach/tools/prosody-score.py score <ab> --judges utmos22 --conds NAME     # 20 s
    python3 -I geckopeach/tools/prosody-score.py table <ab> --base base --cells
    node tools/pk.mjs <repo> man '{"LARYNX.len":0.17}'    # peaks and dips of the closed form per trained vowel
    node tools/eq.mjs <repo> 0.003                         # time domain against closed form with ACOUSTIC.viscous

ARCTIC references: the scratch `vr/bdl` and `vr/slt` sets of the stressed-vowel work (ceiling-ref.py output with
`ann.json`, 250 sentences each); audio stays in the scratchpad.

Clips (before / after, the same sentences as the #source section): https://danbri.github.io/glitchcan-minigam/geckopeach/#spectrum
