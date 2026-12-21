# Geckopeach: voice source, second study (2026-12-21)

Handover lead 4 (https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-handover-20261216.md, section 7):
"the remaining bandwidth and computery sound seem to come from the source". This study measured the source of the
engine against CMU ARCTIC bdl and slt, then screened source changes at the measured levels on the 50 screen sentences.

Data, scripts, transcripts, scores, clips:
https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/source2-20261221

## Decision

**Nothing adopted.** No source change passed the 50-sentence screen for the man, so no change went to the
150-sentence four-judge check, and the woman, boy and girl were not screened past one UTMOS22 test (woman).
With the new knobs at their default (off), the renders of man, woman, boy, girl and the song are byte-identical to
master 1ab92c72 (md5), and check.mjs passes (23 ok, 0 FAIL; speed 12.4 % of one core per voice under a machine load of 9).

## 1. Measurements against real recordings

Tool: `scripts/srcmeasure.py` (Praat through parselmouth). Real: CMU ARCTIC bdl and slt, 30 utterances each.
Engine: master 1ab92c72, the 50 screen sentences (harness TRAIN + HELDOUT + HELDOUT2), 16 kHz. Median over files.
Full values with quartiles: `measures.json`.

| measure | bdl | man | slt | woman | boy | girl |
|---|---|---|---|---|---|---|
| jitter, Praat local (%) | 2.9 | 1.8 | 1.7 | 1.0 | 0.8 | 0.9 |
| shimmer, Praat local (%) | 8.5 | 5.7 | 6.1 | 5.8 | 6.0 | 6.2 |
| HNR, all bands (dB) | 10.1 | 14.5 | 18.2 | 18.4 | 19.2 | 19.1 |
| HNR, 2-5 kHz band (dB) | 5.5 | 7.4 | 5.2 | 10.2 | 12.2 | 11.6 |
| 2.5-6 kHz envelope sync at one period | 0.82 | 0.89 | 0.57 | 0.87 | 0.87 | 0.88 |
| H1-H2 (dB, uncorrected) | -3.5 | +3.8 | +5.3 | -4.4 | -6.9 | -3.1 |
| H1-A3 (dB, uncorrected) | 11.7 | 21.9 | 28.1 | 18.3 | 9.4 | 10.3 |
| H1-H2 change, first to last voiced frame (dB) | -2.4 | +1.1 | -6.8 | +3.8 | +1.0 | -0.3 |
| f0 residual after a 0.2 s median (semitones) | 1.9 | 0.7 | 1.1 | 0.5 | 0.4 | 0.5 |

What the table shows:
- **The upper band is too periodic.** The 2-5 kHz HNR of the engine is 2 dB (man) and 5 dB (woman) over the real
  speakers, and its 2.5-6 kHz envelope is more locked to the period (0.87-0.89; bdl 0.82, slt 0.57). The breathy slt has
  noise in the upper band that is only weakly pulsed.
- **The tilt is wrong in opposite directions.** The man is laxer than bdl (H1-H2 +3.8 against -3.5; H1-A3 22 against 12:
  A3 10 dB weak, as the known 3-4 kHz deficit). The woman is tenser than slt (H1-H2 -4.4 against +5.3), but her A3 is
  10 dB strong (H1-A3 18 against 28: the known 4-6 kHz excess of the larynx tube).
- **Phrase position.** In bdl and slt H1-H2 falls through the utterance (the voice becomes tenser or creaky at the end).
  In the engine it rises (man +1.1, woman +3.8 dB): `rdLoud` and the effort declination make the end laxer.
- **Jitter and shimmer.** The real values are higher, but Praat's local jitter of the engine does not follow the engine's
  own jitter: man jitter 0.005 -> 0.02 (i.i.d. per period) moved Praat jitter only 1.91 -> 1.99 %. The floor of about
  1.8 % comes from the measurement on the radiated signal, not from the source. bdl's 2.9 % includes creak. Compare
  jitter of renders only with renders.

Calibration (16 sentences, man; `measures.json`, `calibration_man_16_sentences`): `hfNoise` 0.07 with the default
`hfFloor` 0.2 (noise pulsed by the flow) gives 2-5 kHz HNR 5.8 dB and sync 0.71: bdl's level on both. Not-pulsed noise
(`hfFloor` 1, 0.1) gives HNR 3.7 and sync 0.30 (too noisy, not pulsed). Flow-pulsed breath noise (`aspiration` 0.08,
`aspPulse` 1) changes the upper band little (6.8 dB). Man Rd 0.5 moves H1-H2 to +1.6 and H1-A3 to 15.4 (towards bdl).
`VOICE_KNOBS.declRd` -1 changes the phrase-position slope only 0.75 -> 0.95 dB (no use at that size).

## 2. Screen: 50 sentences, man

Base: master 1ab92c72. UTMOS22 on all candidates (50 clips); Parakeet-TDT and HuBERT-large (clean, tel) on the
candidates with UTMOS22 not lower by 2 SE. Whisper small.en and Moonshine were not run: the machine was at a load of
8 to 10 (another agent), and Whisper small takes 10 to 20 minutes per condition there. Paired bootstrap SE over
sentences (`research/prosody3-20261216/scripts/cmp5.py`, NSENT=50). WER points, after minus before. Raw: `screen50.txt`.

| tag | change | UTMOS22 d +- SE | Parakeet clean / tel | HuBERT clean / tel | result |
|---|---|---|---|---|---|
| MJ | (a) man jitter 0.01, shimmer 0.06 (towards bdl) | -0.020 +- 0.007 | - | - | fail (UTMOS22) |
| MJ0 | (a) man jitter 0.002, shimmer 0.012 (less) | +0.004 +- 0.005 | -0.8 +- 0.6 / +0.5 +- 0.7 | -0.3 +- 1.0 / -0.5 +- 1.3 | neutral: mean -0.25 +- 0.53 |
| MH | (b) man hfNoise 0.07, flow-pulsed (bdl's HF HNR and sync) | -0.017 +- 0.011 | +0.0 +- 0.6 / +1.3 +- 0.7 | -0.3 +- 1.4 / +1.3 +- 2.0 | fail: mean +0.57 |
| MH2 | (b) man hfNoise 0.12, hfFloor 0.5 | -0.132 +- 0.015 | - | - | fail (UTMOS22) |
| MO6 | (c) man openR 0.6 (open-phase damping) | -0.006 +- 0.001 | - | - | fail (UTMOS22, 6 SE; small) |
| MR | (d) man Rd 0.5 (tenser, towards bdl) | -0.024 +- 0.006 | - | - | fail (UTMOS22) |
| MHR | MH + MR | -0.019 +- 0.013 | +0.0 +- 0.6 / +2.0 +- 1.5 | **-2.8 +- 1.3** / +0.5 +- 2.0 | fail: Parakeet tel, mean -0.06 |
| ME2 | (d) effortRd 0.2 (Rd follows stress twice as much) | -0.013 +- 0.004 | - | - | fail (UTMOS22) |

Woman, UTMOS22 only: WH (hfNoise 0.1, hfFloor 0.5; towards slt's noisy upper band) -0.013 +- 0.019 (base 3.550). Not
judged further, because the same change failed for the man.

## 3. What this means

- UTMOS22 penalises every step towards the measured real-voice aperiodicity: more jitter and shimmer, flow-pulsed or
  plain upper-band noise, even at bdl's measured level. Less jitter (MJ0) is the only change that is not lower. This
  agrees with the first source study (docs/geckopeach-source-20261216.md: drift, jitter, aspPulse, hfNoise flat or worse).
  So the "computery" sound that UTMOS22 hears is not missing aperiodicity in the source.
- Upper-band noise costs Parakeet in the telephone band (+1.3 and +2.0 points): it fills the 300-3400 Hz band with noise.
- A tenser man source (Rd 0.5) helps the judge with no language model (HuBERT clean -2.8 +- 1.3 with MH), as the woman's
  steep tilt cost HuBERT on 2026-12-16. But UTMOS22 is lower by 4 SE on 50 sentences. If intelligibility alone is the
  target, test man Rd 0.5 alone with all four judges on 150 sentences, with the UTMOS22 guard read on 150.
- The tilt gaps (man A3 10 dB weak, woman A3 10 dB strong) are the tube geometry found before (larynx tube resonance;
  skill "Spectrum and losses"), not the glottal pulse: Rd alone cannot correct both H1-H2 and H1-A3 for the woman.

## 4. Code

- `src/tract-core.js`: `Glottis` reads its source knobs from `this.sk` (default: `SOURCE_KNOBS`, so no change).
- `src/engine.js`: a voice's `source` object (voices.js) overrides SOURCE_KNOBS for that voice only
  (`Object.create(SOURCE_KNOBS)` with the voice's fields, so the other keys still follow the global table at use time).
  No voice has a `source` field now. Before this, a source knob could only be global, so it could not pass per voice.
- `tools/knobs.mjs`: knob names `VOICES.<voice>.<field>` and `VOICES.<voice>.source.<key>` (reset on each applyKnobs).
  Note: `VOICES.man.plan` would replace the whole plan of the voice; do not use it as a knob.

## 5. How to run again

    W=<scratch>; S=geckopeach/research/source2-20261221/scripts
    bash $S/cal.sh $W tag man '{"VOICES.man.source.hfNoise":0.07}'        # 16 sentences + source measures, 1 min
    python3 -I $S/srcmeasure.py bdl 60 300 <arctic>/bdl/*.wav               # real recordings (100 500 for women)
    python3 -I $S/srender.py $W/r50/TAG '<knobs>' man 50                     # 50 screen sentences, FLAC 16 kHz
    python3 -I geckopeach/research/prosody2-20261216/scripts/mos2.py . $W/r50/TAG
    python3 -I geckopeach/research/prosody2-20261216/scripts/judge2.py . $W/r50/TAG parakeet-tdt clean,tel
    VOICES=man NSENT=50 python3 -I geckopeach/research/prosody3-20261216/scripts/cmp5.py $W/r50/base $W/r50/TAG

`screen.sh` and `judge.sh` are the loops used here (they name the scratch directory of this session; change W and R).

Clips (64 kb/s MP3, "Two blue fish swam in the tank.", sentence 25):
- man before: https://danbri.github.io/glitchcan-minigam/geckopeach/research/source2-20261221/clips/man-25-before.mp3
- man MH (bdl-level pulsed upper-band noise): https://danbri.github.io/glitchcan-minigam/geckopeach/research/source2-20261221/clips/man-25-MH.mp3
- man MR (Rd 0.5): https://danbri.github.io/glitchcan-minigam/geckopeach/research/source2-20261221/clips/man-25-MR.mp3
- man MH2 (strong noise): https://danbri.github.io/glitchcan-minigam/geckopeach/research/source2-20261221/clips/man-25-MH2.mp3
- woman before / WH: https://danbri.github.io/glitchcan-minigam/geckopeach/research/source2-20261221/clips/woman-25-before.mp3,
  https://danbri.github.io/glitchcan-minigam/geckopeach/research/source2-20261221/clips/woman-25-WH.mp3

## 6. Open

- Man Rd 0.5 for intelligibility (HuBERT clean better by 2.1 SE in MHR): needs 150 sentences, four judges.
- Phrase-final tension (real H1-H2 falls, the engine's rises): a source term that makes the last syllables tenser or
  creaky. `declRd` is too weak at -1; a direct Rd term from phrase position needs the planner (planner.js, not touched here).
- Not tried: a ripple model of the open phase other than `openR`; aspiration level as a function of Rd.
- Whisper small.en and Moonshine were not run on the screen (machine load).
