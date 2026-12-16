# Geckopeach: a more natural voice source (2026-12-16)

Goal: make the "computery" sound less by changing the VOICE SOURCE (glottis), measured by naturalness judges, with
no loss of intelligibility. Reason for this direction: prosody transfer from Kokoro-82M did not close the gap
(`geckopeach/research/prosody-20261216/`): Kokoro scores UTMOS22 4.20 / 4.13, Geckopeach 3.42 (man) / 3.00 (woman),
real speech about 4.35.

Live: https://danbri.github.io/glitchcan-minigam/geckopeach/#source
Data: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/source-20261216

## Result

30 held-out Harvard sentences (harness HELDOUT + HELDOUT2), engine master 8c2faeed (with the fricative and glide
work) against the same engine with the new source defaults. UTMOS22 is the primary judge. WER is the mean of four
judges (Parakeet-TDT, Whisper small.en, Moonshine base, HuBERT large), clean and telephone band (augment seed =
sentence index). Differences are paired over sentences, with a bootstrap SE (2000 draws).

| voice | UTMOS22 before | UTMOS22 after | d +- SE | WER clean before / after (d +- SE) | WER tel before / after (d +- SE) | DNSMOS SIG d +- SE |
|---|---|---|---|---|---|---|
| man | 3.43 | 3.50 | +0.07 +- 0.01 | 20.8 / 21.1% (+0.3 +- 0.7) | 24.5 / 25.0% (+0.5 +- 1.0) | +0.02 +- 0.01 |
| woman | 3.02 | 3.23 | +0.21 +- 0.02 | 23.2 / 23.2% (-0.0 +- 1.2) | 26.6 / 27.1% (+0.6 +- 1.5) | +0.04 +- 0.01 |

Four-judge rule, each judge x condition (WER points, after minus before, +- SE). No cell is worse by more than 2 SE:

| voice | Parakeet clean / tel | Whisper clean / tel | Moonshine clean / tel | HuBERT clean / tel |
|---|---|---|---|---|
| man | +1.9 +- 1.4 / +0.1 +- 1.8 | +0.6 +- 1.9 / +1.1 +- 1.3 | -2.1 +- 2.6 / -4.0 +- 2.0 | +0.6 +- 2.0 / +4.9 +- 2.7 |
| woman | -2.2 +- 2.0 / +0.1 +- 1.9 | +3.5 +- 2.6 / +1.2 +- 2.8 | -3.6 +- 3.4 / -0.4 +- 2.6 | +2.3 +- 1.8 / +1.5 +- 3.0 |

The gain is real but small: the man closes 7% of his gap to Kokoro, the woman 19%. The rest of the gap is not in
the parts of the source tested here (see "What the source is not").

## What changed (adopted)

1. **Woman: laxer glottal pulse, Rd 0.95 -> 2.3** (`voices.js`). Fant's Rd: a larger Rd is a longer open phase and a
   softer closure, so a stronger first harmonic and less energy at 0.5-3 kHz. Her voiced frames were 6 dB weak at
   0-250 Hz and 5-7 dB strong at 0.5-1 and 2-3 kHz against CMU ARCTIC slt. UTMOS22 rose with Rd: 1.4 +0.06,
   1.9 +0.08 (alone); with source-tract interaction 1.4 +0.16, 1.9 +0.18, 2.3 +0.21.
2. **Woman: source-tract interaction, `openR` 0.2** (`voices.js`, `tract-core.js`). The glottal reflection falls
   from 0.9 (closed) towards 0.2 at the peak of the glottal flow, following an approximate flow pulse (sin^2 rise to
   Tp, cos^2 fall to Te): the open glottis damps the tract, so F1 is wider in the open phase and the ringing is less
   regular. Alone (global, old engine): woman +0.08 (0.6), +0.13 (0.3); man no change.
3. **Man: Rd follows loudness, `rdLoud` 0.4** (`voices.js`, `tract-core.js`): Rd x voicing^-0.4 per period, the
   voicing floored at `loudFloor` 0.2. A louder syllable is tenser (more high-frequency energy); a weak syllable and
   the onset and offset of voicing are laxer (breathy onsets and offsets for free, because voicing ramps there).
   UTMOS22 +0.07 at 0.4, 0.7 and 1.0. At 0.7, Parakeet telephone WER was +2.7 +- 1.3 (2.1 SE): rejected; 0.4 passes.

Cost: 7.8% of one core per voice in check.mjs (was 7.5%); 22 checks pass. Boy and girl render byte-identical to
8c2faeed. With every SOURCE_KNOBS value at its default and no new voice fields, the renders of man, woman, boy and
girl (and the song) are byte-identical to 8c2faeed (checked by `cmp` of WAVs).

## Tried and not taken (UTMOS22 on the same 30 sentences; d against the baseline)

| change | knob | man | woman |
|---|---|---|---|
| Rd from F0 (higher pitch tenser), 0.5 / 1.0 | `rdF0` | -0.00 / -0.03 | -0.02 / -0.06 |
| Rd from F0, the other sign (-0.5) (*) | `rdF0` | +0.01 | - |
| breathy onsets, Rd x1.8 decaying over 60 ms | `rdOnset` | -0.01 | -0.01 |
| breath noise pulsed by the flow | `aspPulse` 1 | -0.00 | +0.00 |
| pulsed breath noise, breathiness 0.7 / 1.5 | + `breathiness` | +0.01 / +0.02 | +0.01 / +0.00 |
| 1/f F0 drift, 10 / 25 cents | `drift` | -0.01 / -0.01 | +0.00 / -0.03 |
| more jitter at low voicing | `jitterLow` 1 | -0.00 | +0.00 |
| creak below 0.84 x f0 (man) | `creak` 1 | +0.00 | - |
| global Rd x1.3 / x1.6 | `rdScale` | +0.01 / +0.01 | +0.05 / +0.08 |
| return phase x2 (darker) | `returnPhase` 1 | -0.02 | -0.14 |
| man Rd 0.9 / 1.2 (with rdLoud 0.7: 1.2 / 1.6) (*) | `VOICES.man.Rd` | +0.01 / +0.04 (+0.00 / -0.04) | - |
| aperiodic HF voice noise 0.05 / 0.15 / 0.4 / 1.0 | `hfNoise` | +0.03 / -0.07 / -0.31 / -0.67 | +0.00 / -0.10 / -0.49 / -1.10 |
| woman rdLoud 0.7 on top of Rd and openR | `rdLoud` | - | -0.06 against without |

(*) First pass, rendered while the fricative work landed in the checkout (15 of the man's 30 baseline clips changed;
his baseline UTMOS22 moved 3.42 -> 3.43): indicative only; no woman values are given from that pass.
Rows down to "creak" and the rdScale and returnPhase rows were measured on master 5130e145 (before the fricative
work landed mid-run; baseline 3.42 / 3.00): `research/source-20261216/screen-5130e145/`. The rest on 8c2faeed.
Creak triggers rarely: the man's phrase-final low is -3 st (91 Hz), just at the 0.84 x 108 Hz threshold; with the
threshold at 0.92 the man moved +0.01. UTMOS22 runs are deterministic per input, but differences of 0.01 between
identical inputs in different runs were seen: read anything under 0.03 as zero.

## What the source is not (diagnostics)

- **Static spectrum.** An FFT equaliser that moves the engine's voiced long-term spectrum fully onto CMU ARCTIC bdl /
  slt changed UTMOS22 by -0.04 / -0.03 (half way: -0.01 / +0.01). UTMOS22 does not reward a matched average spectrum.
- **Aperiodicity.** WORLD D4C band aperiodicity of the engine is within 1-3 dB of bdl and slt (0-8 kHz). Adding
  high-passed noise to the voice only lowered UTMOS22. WORLD resynthesis of bdl: 4.35 original, 3.72 resynthesised,
  3.47 with aperiodicity removed, 3.68 with F0 micro-variation smoothed: so a fully periodic source costs about 0.25
  and F0 micro-variation only 0.04, and the engine already has the aperiodicity.
- **F0 perturbation** (drift, jitter, creak): no effect on UTMOS22 at natural levels; jitter 2% with shimmer 10% cost
  the man 0.09 (first pass (*)).

So the remaining gap of 0.9 (man) and 0.9 (woman) to Kokoro is not in the glottal pulse shape, the breath noise, the
F0 perturbation or the average spectrum. Next places to look: the time course of the spectrum (formant transitions,
bandwidths over time, the 3-4 kHz region where the man's voiced frames are 11 dB under bdl), and consonant-vowel
joins.

## Tools and how to repeat

    node geckopeach/tools/source-ab.mjs <work> <cond> '{"VOICES.man.rdLoud":0.4,"SOURCE_KNOBS.openR":0.3}'
    nice -n 10 python3 -I geckopeach/tools/prosody-score.py score <work> --judges utmos22 --conds <cond>
    nice -n 10 python3 -I geckopeach/tools/prosody-score.py score <work> --judges whisper-small --conds A,<cond>
    nice -n 10 python3 -I geckopeach/tools/prosody-score.py score <work> --judges parakeet-tdt,moonshine-base,hubert-large --conds A,<cond>
    python3 -I geckopeach/tools/prosody-score.py table <work> --cells

UTMOS22 takes about 30 s for 60 clips; the four ASR judges about 10 to 20 minutes per condition on 4 shared cores.
Screen with UTMOS22, then run the four judges only on candidates. Knobs: `SOURCE_KNOBS` in `src/tract-core.js`
(rdF0, rdLoud, loudFloor, rdOnset, onsetMs, aspPulse, aspFloor, openR, drift, jitterLow, creakF0, rdMin, hfNoise,
hfHz, hfFloor; all off by default) and the per-voice source fields `rdLoud`, `openR`, `creak` in `src/voices.js`.

Clips (before / after): https://danbri.github.io/glitchcan-minigam/geckopeach/#source

## Woman source revisited on 150 sentences: Rd 1.3, openR 0.5 (2026-12-16, later)

The large-set check (`geckopeach/research/largeset-20261216/`) found that the woman change above (Rd 2.3, openR 0.2)
cost HuBERT +2.8 and Moonshine +3.5 WER points on clean speech. Record, tables and transcripts:
https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/womansource-20261216

- Which part (split on 86eff23a, woman clean, 150 sentences): Rd 2.3 alone HuBERT +0.2, Moonshine +1.7; openR 0.2
  alone +1.4 / -0.9; both +2.5 / +3.3. Both parts cost, each judge objects to a different one, and together they cost
  more. Both weaken F2/F3: a high Rd tilts the source down, and a low glottal reflection over a long open phase widens
  the bandwidths.
- On the current engine (after the tube losses and yielding walls) the old settings and master are level on HuBERT and
  within 1 SE on Moonshine, and master keeps only +0.06 UTMOS22 over the old source (was +0.21). The part that still
  costs is openR 0.2 with Rd 2.3: without the interaction HuBERT is 1.20 +- 0.53 better, but UTMOS22 is 0.024 +- 0.007
  lower.
- Grid (Rd, openR): (2.3, 0.9), (0.95, 0.2), (1.6, 0.2), (1.3, 0.2), (2.3, 0.4), (1.3, 0.5). Adopted **Rd 1.3,
  openR 0.5**: four judges x clean/tel mean -0.39 points, worst cell HuBERT tel +1.20 +- 0.72 (1.7 SE), Moonshine
  clean -2.65 +- 1.21, Parakeet clean -1.11 +- 0.66; UTMOS22 +0.030 +- 0.016 over master (+0.035 +- 0.018 on master
  1e5748bc, after the /w/ change), so +0.09 over the old source.
- (1.3, 0.2) had the best UTMOS22 (+0.041 +- 0.015) but no WER gain (HuBERT +0.09, Moonshine +0.09); not taken.
