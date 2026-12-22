# Hiss and burst levels of the four voices (2026-12-22)

Status: done. Sections 1 to 4 (plan and rule) were pushed before any score was read; the results are in section 5.
Record at the end: docs/geckopeach-hiss-20261222.md

## 1. The fault

The joint steps (src/voice-man.js, voice-woman.js, voice-boy.js, voice-girl.js; fitted to recognisers) made the hiss sounds much louder than in real speech.
The recognisers get peak-normalised sound and do not punish this.

## 2. Real range (fixed now)

- `tools/obstruents.py`: level of a sound against the neighbouring vowel, dB, median over the tokens. /ch jh/ are new in the tool: the loudest 30 ms.
- Real speakers, 100 prompts each. Men: bdl, rms, aew (CMU ARCTIC), p311, p334, p345, p360 (VCTK, other sentences), phone times of research/men-20261222.
  Women: slt, clb, lnh, ljm (CMU ARCTIC, the same prompts as the men). eey is not used: her noise floor is only 24 dB under the vowels (limit: 35 dB).
- Boy and girl: no child recordings. ASSUMPTION: the range of the women.
- Range = lowest to highest speaker median.

## 3. Settings (only gains)

A sound whose level is higher than the loudest real speaker gets a lower gain. A sound inside the range stays as it is. A sound that is weaker than the range also
stays as it is (not the fault of this work) and is reported.

- **R**: such a sound goes to the mean of the real speakers of that sex.
- **U**: such a sound goes to the loudest real speaker.

The crest factor must stay under 19 dB. The man's /sh/ is inside the range (its upper edge: -2.9 dB), but with the other sounds at R it still makes the largest peaks (2 of 100
prompts over 19 dB). So R moves the man's /sh/ to the mean too; U does not (added 15:02 UTC, before any score of the man was made).

A level that falls by less than 2 dB when the gain is 0.3 of its value is not made by the noise (the voicing in the burst window of /b g/): it is not changed (added 14:41 UTC,
before any score).

The gains are found from the levels only (the 100 prompts of section 2), before any judge runs.

## 4. Test and rule (fixed now)

- `sentences.json`: 150 CMU ARCTIC prompts, a random draw from 626 prompts of 5 to 14 words that occur in no file of this repository and in none of the sets of the running
  work (`scripts/unused.py`: text and prompt number). No Harvard sentence.
- Four judges (parakeet-tdt, whisper-small, moonshine-base, hubert-large), clean and telephone, seed 7; UTMOS22. Order: live and R for all voices; U only for a voice whose R fails.
- This is a test of "not worse", because physical values come before fitted values. d = four-judge mean (clean and telephone) of the setting minus the live voice, points of word errors.
  - d(R) < +1.0: adopt R. Else d(U) < +1.0: adopt U. Else adopt nothing, and find by one ablation (groups: sibilants and affricates; /f th/ and voiced fricatives; stops) which
    sounds carry the loss.
- Clean and telephone are reported apart, with the paired bootstrap SE. The rule uses the point value, so with an SE of about 0.5 a true loss of 1.0 can pass in about half of the cases.
- For information, not in the rule: moonshine-base and UTMOS22 with equal loudness of the vowels in place of equal peaks (HuBERT, Parakeet and Whisper normalise the level themselves).
- Peaks: raw peak and crest factor of the 150 sentences and of the 70 sentences of research/voices-20261222/sentences.json. The page's chain in Chromium: no clipped sample.

## 5. Results

16:15 UTC, woman, R minus live, 150 sentences: +1.74 +- 0.34 points (clean +0.73 +- 0.38, telephone +2.74 +- 0.50), UTMOS22 -0.109 +- 0.010: **R fails**. U is next.

16:42 UTC, man, R minus live, 150 sentences: +0.68 +- 0.23 points (clean +0.87 +- 0.31, telephone +0.49 +- 0.30), UTMOS22 -0.092 +- 0.006: **R passes, adopted** (`adopted.json`, `src/voice-man.js`).

17:22 UTC, boy, R minus live, 150 sentences: +1.11 +- 0.37 points (clean +0.77 +- 0.61, telephone +1.46 +- 0.45), UTMOS22 -0.145 +- 0.011: **R fails** (by 0.1 points; the rule stands). U is next.

18:05 UTC, girl, R minus live, 150 sentences: +0.83 +- 0.32 points (clean +0.41 +- 0.36, telephone +1.24 +- 0.50), UTMOS22 -0.085 +- 0.009: **R passes, adopted**.

18:30 UTC, woman, U minus live, 150 sentences: +1.11 +- 0.28 points (clean +0.75 +- 0.39, telephone +1.48 +- 0.45), UTMOS22 -0.083 +- 0.009: **U fails too** (by 0.1 points).
So by the rule nothing is adopted for the woman. The ablation (written now, before its scores): U only for the sibilants and affricates (`Usib`), U only for the /t k/ bursts (`Ustop`), the
same 150 sentences. The rest of the loss of U is given to /f/ by subtraction (this assumes that the parts add up). It finds the sound group; it cannot adopt a setting.

18:53 UTC, boy, U minus live, 150 sentences: +0.71 +- 0.35 points (clean +0.34 +- 0.56, telephone +1.08 +- 0.46), UTMOS22 -0.108 +- 0.009: **U passes, adopted**.

20:00 UTC, ablation for the woman, minus live: `Usib` +0.82 +- 0.25 (clean +0.39, telephone +1.24), `Ustop` +0.11 +- 0.24. The sibilants and affricates carry the loss. **Nothing is adopted
for the woman.**

## 6. Files

- `adopted.json`: the gains on master. `set-<voice>.json`: all settings. `real.json`, `levels/`: tokens and `table.md`. `attrib-*.json`: which fitted value made the excess.
- `scores.jsonl.gz`: judge texts (d = voice and setting, j = judge, l = 1 for equal loudness, v = clean and telephone). `clip*.json`: page chain [label, voice, raw peak, output peak, clipped
  samples]. `peaks150.json`: [id, raw peak, crest factor, phones].
- `scripts/bake.sh`: makes src/voice-*.js again. `scripts/render.mjs`, `judge.py`, `decide.py`: the test. `scripts/clip.cjs`: the page chain. `scripts/clips.py`: the MP3 files.
