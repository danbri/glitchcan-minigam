# Geckopeach: the /l r/ gesture fitted again with the lateral branch open (2026-12-21)

Question: the lateral branch (docs/geckopeach-lateral-20261220.md; `latArea` 0.5 in the man, woman and girl plans) gave
small judge gains, because the /l/ articulators were set for a tract without the branch: in the closed form the branch
with refitted articulators lowers the /l/ floor 5.62 -> 4.98 dB, but rendered with the old /l/ only 0.06-0.11 dB. Words
with /l r/ are still the most-missed class (man 20.6 %, woman 23.2 %, recording 3 %). Does one /l/ (and /r/) target per
allophone, fitted with the branch open to CMU ARCTIC bdl, make the voice more intelligible?

Short answer: **the fit gives a large spectral gain and no intelligibility gain.** One fitted target per allophone
(onset, coda, syllabic) lowers the rendered /l/ distance to bdl from 7.60 to 6.86 dB (own class offset) and from 10.0 to
7.6 dB (vowel offset), the largest /l/ gain in the series (the branch alone: 0.06-0.11 dB). But on 50 sentences every
full-strength target was worse on the judges (four-judge-style mean +0.3 to +0.8 points, Parakeet worse, UTMOS22 -0.006
to -0.020). Half-way to the target (`lFit` 0.5) was neutral on 50 sentences (mean -0.06, /l r/ words missed 11.2 ->
10.4 %) and went to the 150-sentence four-judge check: see section 6. /r/: the fit lowered the own-offset /r/ distance
(8.10 -> 7.43 dB) but raised the vowel-offset one (9.11 -> 9.24 dB); judged in section 5.
SEE SECTION 6 FOR THE DECISION.

Tools and data: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/lgesture-20261221

## 1. What changed in the engine (off by default)

- `src/planner.js`: two gesture knobs, `GESTURE_KNOBS.lFit` and `rFit` (0 = off, range 0-1.2): the share of the way from
  the rule's /l/ (/r/) target to a fitted target. The fitted targets are a new knob table `LIQUID_KNOBS`, keys
  `<l|r>_<allophone>_<field>`: allophones `l_onset` (a vowel follows in the word), `l_coda` (none follows), `l_syl` (a
  coda after an unstressed AH/AX of the same word), `r_onset`, `r_coda`; fields `tipPlace`, `tipDeg`, `bodyPlace`,
  `bodyDeg` (absolute), `dq0`-`dq3` (offsets of the 4 mode weights from the rule's), `lipAp` (cm^2), `lat` (branch port
  area, cm^2; mixed with the rule's latArea x latCoda, or latR). null = the rule's value. A voice `plan` may set
  `LIQUID_KNOBS` (plan() now maps that table too).
- With lFit 0 and rFit 0 the planner writes the same events as before: man, woman, boy, girl and a song render
  byte-identical to master (md5, `bytes.sh` text with many /l r/), and check.mjs passes.
- The fitted values are NOT in the source defaults (all null): the candidates are knob files in the research folder
  (`k-*.json`), made by `tools/lgknobs.py` from a fit.

## 2. Closed-form fit (tools/lgesture.mjs)

Frames: the free-area study's cache (freearea-cf.mjs `--frames`, 25 bdl sentences, the engine state of condition B at
each voiced 20 ms frame): 244 /l/ frames (onset 141, coda 75, syllabic 28) and 134 /r/ frames. The fit uses the mid frames
(20-80 % of the segment: /l/ 89 / 45 / 18). One shared target per allophone, Levenberg-Marquardt, a weak prior to the
frames' mean state, physical bounds (tip place 0.8-0.95, tip degree 0.5-0.97, body place 0.4-0.75, body degree 0-0.9,
mode offsets +-1.5, lips 0.3-3 cm^2, branch 0-1.5 cm^2). Branch at the adopted geometry (LATERAL_KNOBS at 0.75, len 0.23).
Two objectives: "vow" (only the static band offset of the free-area vowel fit, `cf-free24.json`, removed: a spectral
error common to all /l/ frames stays) and "own" (the class's own offset removed too, as freearea-cf.mjs framedist).
Cross-validation: two folds by sentence (odd / even). Mean dB over mid frames (vow objective; `cf-L-vow.json`):

| set | free parameters | onset fit / cv | coda fit / cv | syl fit / cv |
|---|---|---|---|---|
| base | the frame's state, branch shut | 14.17 | 12.98 | 15.03 |
| lat | branch area | 13.42 / 13.42 | 12.38 / 12.38 | 13.94 / 13.94 |
| tip | tip place, degree | 10.86 / 10.89 | 10.37 / 10.60 | 11.59 / 11.76 |
| tiplat | tip + branch | 10.07 / 10.12 | 9.57 / 9.57 | 10.42 / 10.56 |
| gest0 | tip, body, 4 modes | 8.38 / 8.44 | 7.83 / 8.07 | 8.60 / 9.00 |
| **gest** | gest0 + branch | **7.70 / 7.76** | **7.38 / 7.51** | **7.38 / 7.91** |
| gestlip | gest + lips | 7.52 / 7.57 | 7.21 / 7.43 | 7.21 / 7.71 |
| bodylat | gest with the rule's tip | 8.62 / 8.36 | 7.61 / 7.75 | 7.61 / 8.06 |

The cross-validated numbers are close to the fitted ones: one target per allophone is not over-fitted. The base number is
high (14 dB against 8.3 with the own offset): the engine's /l/ has 5-7 dB too much energy below 1 kHz relative to the
rest of its spectrum, compared with bdl's /l/ and with the vowels' channel offset.

Fitted targets (gest, vow), against the man's rule (tip 0.87 / 0.85, body 0.5 / 0.8 from his plan, AO modes reduced 0.15,
branch 0.5):

| allophone | tip place | tip degree | body place | body degree | dq0..dq3 | branch cm^2 |
|---|---|---|---|---|---|---|
| onset | 0.914 | 0.678 | 0.53 | 0.67 | +1.07 +0.62 +0.26 +0.07 | 0.73 |
| coda | 0.910 | 0.758 | 0.48 | 0.34 | -0.21 +0.30 0.00 -0.31 | 1.5 (bound) |
| syl | 0.904 | 0.611 | 0.53 | 0.71 | +0.80 +0.56 +0.25 +0.08 | 1.5 (bound) |

Reading: all three want the tip further forward (0.91, between alveolar 0.87 and dental 0.93) and less closed (wider
lateral passage), and a larger pocket. The coda (dark) /l/ has the body further back (0.48) and a narrower pharynx
(dq0 < 0), the onset (clear) /l/ a wider pharynx (dq0 +1.07): the clear/dark split comes out of the data. The own
objective gives a narrower tip (0.87-0.92 / 0.72-0.92) and smaller changes (`cf-L-own.json`).

/r/ (`cf-R-vow.json`): base onset 12.05, coda 10.83 dB; gest 8.43 / 8.33; the tip degree runs to its lower bound 0.5
(rule 0.7) and the fits differ much between parameter sets (several minima): the /r/ target is not well determined.

## 3. Rendered (condition B, man, `tools/lgdist.mjs`)

Condition B of the copy-synthesis study (planner on bdl's phone times and f0) rendered with each candidate, measured on the
same frames: own class offset / vowel offset, dB. Every 3rd vowel frame. Base = master (latArea 0.5). Full table:
`rgrid-B.txt`.

| candidate | /l/ | onset | coda | syl | /r/ | vowel |
|---|---|---|---|---|---|---|
| base (master) | 7.60 / 10.00 | 7.80 / 10.24 | 6.61 / 9.44 | 7.34 / 10.31 | 8.10 / 9.11 | 7.25 |
| LA: gest, lFit 1 | 6.86 / 7.62 | 7.01 / 7.90 | 6.15 / 7.15 | 6.19 / 7.47 | 8.11 / 9.05 | 7.14 |
| LC: gest, lFit 0.5 | 6.98 / 8.32 | 7.18 / 8.57 | 6.17 / 7.78 | 6.48 / 8.54 | 8.11 / 9.09 | 7.16 |
| LB: gestlip | 6.80 / 7.59 | 6.95 / 7.90 | 6.03 / 7.10 | 6.20 / 7.41 | 8.10 / 9.06 | 7.13 |
| LD: gest pooled (one target) | 6.93 / 7.76 | 6.96 / 7.83 | 6.47 / 7.57 | 6.08 / 7.95 | 8.10 / 9.07 | 7.14 |
| LE: bodylat (rule tip) | 6.89 / 8.46 | 6.89 / 8.81 | 6.40 / 7.94 | 6.28 / 8.04 | 8.10 / 9.10 | 7.16 |
| own-objective gest | 7.50 / 8.95 | 7.19 / 8.68 | 6.45 / 9.19 | 6.73 / 9.68 | 8.09 / 9.03 | 7.17 |
| RB: /r/ gestlip, rFit 1 | 7.54 / 9.97 | | | | 7.43 / 9.24 | 7.24 |

Unlike the branch alone, the fitted gesture survives the render: /l/ -0.74 dB (own) and -2.4 dB (vow). The vowel frames
also gain 0.1 dB (the /l/-vowel transitions). Per-allophone targets beat one pooled target in the coda (6.15 vs 6.47).

## 4. Screen on 50 sentences (man; Parakeet + Whisper, clean + telephone; UTMOS22)

Base: master (latArea 0.5) transcripts. Change against master, paired-bootstrap SE (`cmp4.py`); /l r/ words: share of
reference words with /l r/ (CMUdict) missed over both judges and conditions (`lrwords.py`; base 11.2 %, other 9.2 %).

| candidate | mean | Whisper clean / tel | Parakeet clean / tel | UTMOS22 | /l r/ missed | other missed |
|---|---|---|---|---|---|---|
| LA gest lFit 1 | +0.45 | -1.0 / -0.3 | +1.3 / +1.8 | -0.008 +- 0.006 | 11.0 % | 9.9 % |
| LB gestlip | +0.76 | -1.0 / 0.0 | +1.0 / **+3.1 +- 1.3** | **-0.020 +- 0.009** | 11.8 % | 9.8 % |
| **LC gest lFit 0.5** | **-0.06** | -1.0 / -0.8 | +0.8 / +0.8 | +0.001 +- 0.005 | **10.4 %** | 9.6 % |
| LD pooled | +0.57 | -1.3 / +0.3 | **+1.3 / +2.0** (> 2 SE) | -0.006 +- 0.006 | 10.8 % | 10.1 % |
| LE bodylat | +0.32 | 0.0 / 0.0 | +0.3 / +1.0 | -0.009 +- 0.006 | 11.4 % | 9.7 % |
| RB /r/ gestlip, rFit 1 | **+4.52** | **+6.9** / +3.6 | **+2.3 / +5.3** | **-0.057 +- 0.013** | 20.5 % | 11.1 % |

The pattern is the same in every /l/ candidate: Whisper gains about 1 point clean, Parakeet loses 1-3 points (its base is
very low, 4.3 % clean). A closer spectral match does not make a clearer /l/ for every listener, and the full-strength
targets cost naturalness (UTMOS22). In the transcripts the misses are mostly function words (a > the), and
"The lazy cow lay" > "The lazy Cowley and": an /l/ after a vowel heard as part of the vowel.

## 6. The four-judge rule on 150 sentences (LC: lFit 0.5)

SECTION6

## 7. Clips

CLIPS

## 8. Limits and next steps

- The spectral target is bdl's /l/ in the closed form at the engine's own state; the judges do not reward the full match.
  The 5-7 dB low-band excess of the engine's /l/ (section 2) may be partly the source (Rd, voicing) during /l/, which
  this fit can only reach through the articulators.
- 50 sentences with two judges have SE 0.3-2 per cell; the screen chose by mean, failing cells and UTMOS22.
- The target is fitted on one male speaker; the woman uses the man's fractions and the branch area in cm^2.
- Next: a judge-in-the-loop search over lFit and the per-allophone tip degree only (the tip is where Parakeet and
  Whisper disagree), and an /l/ source term (Rd during /l/).

## 9. How to run again

    S=<dir from tools/ceiling-ref.py>; F=<freearea-cf.mjs --frames cache>
    nice -n 10 node geckopeach/tools/lgesture.mjs fit $S $F geckopeach/research/freearea-20261220/cf-free24.json cf-L.json --class L [--own] [--sets base,lat,gest]
    python3 geckopeach/tools/lgknobs.py cf-L.json gest --fit 0.5 > k.json
    node geckopeach/research/lateral-20261220/lat-render.mjs $S tag "$(cat k.json)"
    node geckopeach/tools/lgdist.mjs $S $F base,tag
    # judges: tools/errors/render.py, judge.py (50); research/prosody2-20261216/scripts/judge2.py, mos2.py (150)
    VOICES=man python3 -I geckopeach/research/prosody3-20261216/scripts/cmp5.py <base dir> <candidate dir>
    VOICES=man python3 -I geckopeach/research/lateral-20261220/lrwords.py . <run dir> ...

Wall time (4 cores shared with another agent): one closed-form allophone fit of all sets 4-5 min; one rendered candidate
30 s; one 50-sentence candidate with two judges and UTMOS22 about 8 min; one 150-sentence voice with four judges about
25 min.
