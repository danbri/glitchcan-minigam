# Geckopeach: formant bandwidths, formant motion and yielding walls (2026-12-16)

Goal: a less "computery" voice (naturalness) with no loss of intelligibility. Leads from the spectrum work
(docs/geckopeach-spectrum-20261216.md, commit cffbff89): the engine's B2 and B3 are narrower and steadier than real speech,
and its F2 moves less inside vowels. This work looked for physical causes of bandwidths that change in real speech and
tested each one as an engine change (not as post-processing).

Live: https://danbri.github.io/glitchcan-minigam/geckopeach/#bandwidth
Data and scratch tools: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/bandwidth-20261216

## Result

Adopted: **yielding walls**, `ACOUSTIC.wall` 0.7 (`src/tract-core.js`), vowels retrained, and `outGain` 3.85 (below). Baseline: master 0c86691e (the
consonant work merged on top of the spectrum work). 30 held-out Harvard sentences (harness HELDOUT + HELDOUT2), man and
woman, 48 kHz. UTMOS22 is the primary judge, DNSMOS the guard; WER is the mean of four judges (Parakeet-TDT, Whisper
small.en, Moonshine base, HuBERT large), clean and telephone band. Differences are paired over sentences, bootstrap SE
(2000 draws).

Adopted together with the walls: `ACOUSTIC.outGain` 3.4 -> 3.85. The walls take energy from the tube's output but not
from the sources that bypass it (bursts at the lips, lip-jet noise, the voice bar), so at wall 0.7 the vowels fell about
1.1 dB against them; 3.85 puts the loud-frame vowel level back within 0.2 dB of master (`tools/lev.mjs`), the same
calibration that set 3.4 (skill, "Acoustics").

| voice | UTMOS22 before / after (d +- SE) | DNSMOS SIG d / OVRL d | WER clean before / after (d +- SE) | WER tel before / after (d +- SE) |
|---|---|---|---|---|
| man | 3.56 / 3.57 (+0.01 +- 0.02) | +0.02 +- 0.01 / +0.01 +- 0.01 | 19.5 / 19.4% (-0.1 +- 1.1) | 23.5 / 21.9% (-1.5 +- 1.3) |
| woman | 3.36 / 3.44 (+0.08 +- 0.02) | -0.01 +- 0.01 / -0.02 +- 0.01 | 22.8 / 23.1% (+0.3 +- 1.3) | 27.0 / 26.0% (-1.0 +- 1.5) |

Four-judge rule, each judge x condition (WER points, after minus before, +- SE); no cell is worse by more than 2 SE:

| voice | Parakeet clean / tel | Whisper clean / tel | Moonshine clean / tel | HuBERT clean / tel |
|---|---|---|---|---|
| man | +0.7 +- 2.1 / -1.2 +- 2.0 | +0.1 +- 2.7 / -2.5 +- 1.9 | +0.7 +- 1.8 / +0.0 +- 2.8 | -1.8 +- 2.7 / -2.5 +- 2.9 |
| woman | +0.2 +- 2.1 / +0.1 +- 2.9 | +0.9 +- 3.4 / +2.2 +- 3.1 | +0.9 +- 3.3 / -3.2 +- 3.8 | -1.0 +- 1.1 / -3.3 +- 2.2 |

So the woman's naturalness rises by 4 SE and the man's does not change; intelligibility does not change for either.
Without the outGain step (walls 0.7 alone): UTMOS22 man +0.00 +- 0.01, woman +0.06 +- 0.02, every four-judge cell also
within 2 SE; DNSMOS OVRL woman -0.03 +- 0.01. Walls 1 with the same level step: man -0.02 +- 0.02, woman +0.09 +- 0.02.
Gap to Kokoro (UTMOS22 4.20 / 4.13): the woman closes 10% of it.

check.mjs: 22 checks pass. gpu-check.mjs on Node Dawn (lavapipe) with the walls and the high shelf on: GPU against CPU
over 512 random shapes, max |dF| 0.06 Hz; warped tract 0.04 Hz. Cost: about 1.5 to 2 points of a core more per voice
(back-to-back renders: 5.3-6.6% before, 7.0-8.6% after, under load from other jobs).

## The physical causes, measured one by one

Burg bandwidths (Praat, 5 formants to 5000 Hz man and 5500 Hz woman, 20-80% of stressed vowels, 80 CMU ARCTIC sentences,
`tools/dyn.py`) and closed-form -3 dB bandwidths of the trained vowels (`tools/fb.mjs`):

| source | Burg B1 / B2 / B3 (Hz) | SD log B1 / B2 / B3 |
|---|---|---|
| bdl | 71 / 150 / 231 | 0.26 / 0.29 / 0.29 |
| man, master 0c86691e | 70 / 116 / 195 | 0.20 / 0.13 / 0.18 |
| man, glottal shelf 0.2 | 74 / 116 / 184 | 0.19 / 0.11 / 0.15 |
| man, walls 0.7 (adopted) | 76 / 116 / 206 | 0.17 / 0.14 / 0.18 |
| slt | 116 / 196 / 292 | 0.19 / 0.32 / 0.35 |
| woman, master 0c86691e | 89 / 139 / 164 | 0.27 / 0.15 / 0.15 |
| woman, glottal shelf 0.2 | 95 / 141 / 156 | 0.27 / 0.14 / 0.14 |
| woman, walls 0.7 (adopted) | 89 / 140 / 174 | 0.26 / 0.16 / 0.16 |

1. **Glottal open-phase damping (source-tract interaction).** The glottal reflection falls with the flow (`openR`). Man
   openR 0.4 / 0.5 / 0.6 / 0.75: UTMOS22 -0.01 / -0.01 / -0.00 / -0.00. Woman (has 0.2) 0.1 / 0.35 / 0.5: +0.00 / -0.00 /
   -0.01. Her earlier +0.21 (source work) was the Rd change; the coupling itself is flat.
2. **Subglottal coupling** (new, `SOURCE_KNOBS.subglottal`, off). The energy the open glottis no longer reflects goes into a
   trachea (uniform lossy tube, 1.19 x the tract, quarter-wave resonances near 470, 1400, 2300 Hz for the man) and part of
   it returns: the known cause of B2 jumps and pole-zero pairs near Sg2 in real vowels. The glottis is a two-port
   [[r, t], [t, -r]] with r^2 + t^2 = 0.9^2, so the closed phase, the closed form and the trained vowels do not change.
   Woman -0.02, man (with openR 0.5) -0.01, with openR 0.3 -0.02; with the source also driving the trachea (`subSrc` 1)
   man -0.02, woman -0.07. Not taken.
3. **Frequency-rising boundary-layer loss** (new, `ACOUSTIC.hfLoss`, off). Viscous and thermal loss grows as sqrt(f), so
   it should widen B2/B3 more than B1; the engine's losses are flat in frequency. A per-section filter costs too much CPU,
   so the rise is lumped at the glottal end: the closed-glottis reflection runs through a first-order high shelf (1 at DC,
   1 - hfLoss far above hfLossHz 2 kHz), a filter in w = z^2 like the lip filter (a filter in z couples the even and odd
   step lattices: the output left the closed form by 0.3 dB). Closed form B2 +4 to +20 Hz, B3 +0 to +26 Hz (0.2); Burg
   does not see it (table). UTMOS22 0.2: man -0.01, woman -0.01; 0.35: -0.03, +0.01. Not taken.
4. **Yielding walls** (new, `ACOUSTIC.wall`, adopted at 0.7). The soft walls move with the pressure: a mass-resistance
   load per unit wall area (mass 1.5 g/cm^2, resistance 1000 dyn s/cm^3, in the range of Ishizaka, French and Flanagan
   1975 for relaxed tissue), lumped every 3 junctions as a third port (like the piriform branch). Its load is a first-order
   filter in w with one sample of delay, so the closed form (`transfer.js`) and the WGSL copy include it exactly (time
   domain against closed form: spread 0.0000 dB for AA, IY, UW). Effects (closed form, man, wall 0.7): F1 of closed vowels
   up 30-50 Hz at wall 1 (retraining puts them back), B1 IY 82 -> 100 Hz, UW 92 -> 112, IH 74 -> 84, open vowels +2 to
   +6; B2/B3 unchanged; and a tract closed at the lips now has its lowest resonance at 186 Hz (woman 180) with a
   bandwidth of 140 Hz, where the rigid tube had none. So the change is largest where F1 is low: near every closure, at
   the edges of each syllable, the bandwidth of F1 grows, as in real speech. UTMOS22 (d against master): wall 0.5 man
   +0.00 +- 0.01, woman +0.05 +- 0.02; 0.7 +0.00 +- 0.01, +0.06 +- 0.02; 1 -0.03 +- 0.02, +0.06 +- 0.02; 2 -0.26 +- 0.03,
   -0.04 +- 0.02. The walls take energy from the tube's output but not from the sources that bypass it (bursts at the
   lips, lip-jet noise, the voice bar): loud-frame level -1.8 / -1.5 dB at wall 1, -3.1 / -2.4 dB at wall 2 (man / woman,
   `tools/lev.mjs`), which shifts the vowel-consonant balance; outGain 3.85 restores it at 0.7 (+0.01 / +0.02 UTMOS22 more).
   Heavier walls (mass 2.5, wall 1): man +0.02 +- 0.02, woman +0.07 +- 0.02 (not judged further).
5. **Radiation** and **nasal coupling**: not changed. Radiation is already area-dependent (Flanagan piston load). The
   velum opens 70 ms before a nasal; anticipatory nasalisation is a consonant-timing knob (`velumLead`, consonant work).

## Formant motion

Per stressed vowel, F2 path at 10/30/50/70/90% of the vowel minus mid-vowel, bdl against the engine (same ARCTIC
sentences, `tools/vmove.py`). Engine vowels are 2 x bdl's duration (`durScale` 2), so a transition of the same length
covers half the share of the vowel; the normalised measure under-reads the engine. Within that, the engine is flat in the
middle of AA AO OW UW IY (mid-vowel |dF2| 7-12 Hz, bdl 23-50) and AW barely glides (F2 path 58 -> -87 Hz around mid,
bdl 317 -> -216).

Tried: **vowel-to-vowel coarticulation** (new, `VOWEL_KNOBS.v2v`, off; Ohman 1966): at `v2vAt` 0.6 of a vowel the tongue
body (mode weights; optionally the lips) moves `v2v` of the way to the next vowel of the phrase across 1-3 consonants (not
across velars, which set the mode weights themselves). At 0.4: F2 speed man 3.10 -> 3.24 Hz/ms, woman 3.18 -> 3.47 (bdl
4.56, slt 6.14); mid-vowel F2 movement AO 38 -> 69 Hz (bdl 76), AA 17 -> 37 (55), UW 32 -> 90 (85), OW 29 -> 85 (62,
too much). UTMOS22 0.25 / 0.4 / 0.4 at 0.4 of the vowel / 0.4 with lips / 0.6: man -0.01 / -0.01 / -0.02 / +0.00, woman
-0.00 / -0.00 / -0.02 / -0.00 (screened before the consonant merge). Closer to real trajectories, not rated more natural.
Not taken. Earlier screens (spectrum work) of `vowelSpeed`, `visc`, `viscAt` were also flat.

## Lessons

- UTMOS22 was flat (within 0.03) for every source and motion change here; it moved for the walls (woman) and, in the
  spectrum work, for the 1/r loss. Both are losses that depend on the tract shape and change through the syllable.
- Burg bandwidths of the engine follow the closed form; most of the gap to bdl/slt B2/B3 (35-130 Hz) is not reached by
  any physical loss tried here. Part of the real speakers' wide, variable B2/B3 may be estimation over moving formants and
  noise: do not tune a loss to the Burg numbers.
- A frequency-dependent element in the waveguide must be a filter in w = z^2 (one audio sample), with any port delay a
  whole sample: a filter or delay in z couples the even and odd step lattices and the output leaves the closed form.
- A change that adds loss in the tube also changes the vowel-consonant balance (bypass sources keep their level): measure
  the vowel level and say what was done about it.

## Tools and how to repeat

Scratch tools in `geckopeach/research/bandwidth-20261216/tools/` (paths point at the scratchpad; edit before use):

    tools/mkvar.sh NAME '<sed tract-core>' '<sed articulators>' '<sed voices>' '<sed planner>'   # copy + retrain
    tools/ab.sh NAME '<knobs json>' [COND]      # 30 Harvard renders (source-ab.mjs) + UTMOS22
    tools/mbw.sh NAME [knobs.json] [TAG]        # 80 ARCTIC renders, Burg bandwidths (dyn.py), F2 paths (vmove.py)
    node tools/fb.mjs <repo> man '{"ACOUSTIC.wall":1}'   # closed-form F1-F3 and -3 dB bandwidths per trained vowel
    node tools/eqwall.mjs <repo> 1               # time domain against closed form with ACOUSTIC.wall
    python3 -I tools/dns.py <ab> B2 W07          # DNSMOS SIG / OVRL, paired

UTMOS22 screen files: `research/bandwidth-20261216/scores-utmos22-*.json` (conditions as named in NOTES.md).
