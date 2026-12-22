# Less robotic man voice: listening samples (2026-12-22)

Status: a prototype for the owner's ear. Nothing is adopted. The live voices do not change: the new knobs are off by default, and one test sentence is
byte-identical to master in all four voices (`scripts/offcheck.mjs`). The branch is `wip/geckopeach-lessrobotic`.

Question: the words are clear, but the voice sounds like a robot. Which of the measured differences to seven real men
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-men-20261222.md) make it sound less like a robot when we remove them?

## Listen

| file | order (0.7 s of silence between, same vowel level in all clips) | text |
|---|---|---|
| `less-robotic-quick.mp3`, 19.5 s | A, E, then A, E | "That's a pretty good idea, but let me think about it." / "I'll put the kettle on, and you can tell me all about your day." |
| `less-robotic-parts.mp3`, 34.5 s | A, A2, B, C, D, E | "We got a little lost on the way to the city, so we're a bit late." |

## Versions (`settings.json`, made by `scripts/settings.py`)

- **A**: the live man voice.
- **A2**: A with the lower hiss gains (setting R of the man from the branch `wip/geckopeach-hiss`). B to E contain them too.
- **B**: less regular source. Breath noise in pulses with the glottal flow (2 to 6 kHz), slow pitch drift (18 cents), jitter and shimmer that are correlated in time.
- **C**: sentence contour. More pitch fall and level fall, a lower end, unequal accents (each second accent is weaker), weaker unstressed vowels.
- **D**: flaps for /t d/ before a weak vowel, and more formant movement in vowels.
- **E**: B, C and D together.

New knobs, off by default: `SOURCE_KNOBS` `jitCor shimCor corRho hfLp`; `VOWEL_KNOBS` `flapTD viscRamp`; `VOICE_KNOBS` `accentAlt accentAltDb`. `viscRamp` is not used in
these settings: a ramp gave less movement than a step. `CONS` is now a table that a voice can set (as on the hiss branch).

## Measures (30 ARCTIC prompts, the scripts of the men study; the men are seven real men)

| measure | men, range | A | A2 | B | C | D | E |
|---|---|---|---|---|---|---|---|
| harmonics to noise, 2-5 kHz, dB | 2.4 to 6.7 | 10.7 | 10.1 | **3.7** | 10.8 | 9.8 | **3.3** |
| jitter, % | 2.64 to 3.93 | 1.75 | 1.82 | **2.83** | 1.51 | 1.80 | 2.62 |
| shimmer, % | 7.0 to 11.1 | 5.3 | 5.4 | **7.7** | 5.6 | 5.7 | **8.1** |
| cepstral peak, dB | 1.48 to 2.18 | 4.28 | 4.27 | 2.32 | 4.37 | 4.31 | 2.24 |
| H1-H2, dB (must stay in the range) | -3.7 to 4.8 | 1.7 | 1.7 | 1.9 | 3.3 | 1.7 | 3.5 |
| tilt H1-A3, dB (must stay in the range) | 8.7 to 24.4 | 17.6 | 17.4 | 18.2 | 17.6 | 18.2 | 18.9 |
| pitch fall, semitones | 2.9 to 4.3 | 1.35 | 1.35 | 1.45 | **3.1** | 1.33 | **3.2** |
| level fall, dB | 3.5 to 6.7 | 1.6 | 1.7 | 1.7 | 3.4 | 1.7 | **3.8** |
| SD of the vowel levels, dB | 3.4 to 5.8 | 2.2 | 2.2 | 2.3 | **3.5** | 2.1 | 3.3 |
| F2 speed in long vowels, % in 10 ms | 2.0 to 3.2 | 1.0 | 1.0 | 1.1 | 1.1 | 1.9 | 1.9 |
| F2 change in a single vowel, % | 7.1 to 8.9 | 4.0 | 4.6 | 4.1 | 4.4 | **7.7** | **7.6** |
| F1 change in a single vowel, % | 7.4 to 11.4 | 5.4 | 5.4 | 5.5 | 5.6 | **7.4** | 6.8 |
| /t/ before a weak vowel: closure, ms | 22 to 37 | 89 | 89 | 89 | 90 | **36** | 39 |
| /d/ before a weak vowel: closure, ms | 17 to 45 | 85 | 85 | 86 | 85 | **31** | **35** |
| /s/ level, dB | -15 to -1.5 | +4.1 | -9.4 | -9.0 | -9.6 | -9.4 | -9.3 |

**Bold**: in the range of the men, and moved by this version. Values without bold stop just outside the nearest man. The full table is `measures-table.txt`.
The harmonics-to-noise value goes past the nearest man (6.7 dB) to the low part of the range. The jitter alone does that: a test with the jitter and
no added noise had nearly the same value.

## Words and predicted quality (30 prompts, 309 words, clean)

| | A | A2 | E | E minus A | E minus A2 |
|---|---|---|---|---|---|
| Parakeet, word errors % | 3.2 +- 1.6 | 2.3 +- 1.0 | 3.6 +- 1.3 | +0.3 +- 1.0 | +1.3 +- 0.8 |
| Moonshine base, word errors % | 13.6 +- 2.5 | 13.3 +- 2.4 | 16.8 +- 3.6 | +3.2 +- 2.9 | +3.6 +- 2.5 |
| mean of the two | 8.4 +- 1.7 | 7.8 +- 1.4 | 10.2 +- 2.2 | +1.8 +- 1.4 | +2.4 +- 1.4 |
| UTMOS22 | 3.69 +- 0.03 | 3.62 +- 0.03 | 3.24 +- 0.04 | -0.45 +- 0.03 | -0.37 +- 0.03 |

30 sentences prove little about words: E can be equal to A or about 4 points worse. UTMOS22 is clear: it likes E much less. Against A2: B -0.17 +- 0.02,
C -0.02 +- 0.02, D -0.10 +- 0.02. This machine judge also gave a lower score for real pitch contours on the engine's sound, so it does not replace an ear.

## Faults seen

- **A click at "t b" ("met by")**: a pressure pulse at the start of the /b/ closure after a /t/ release. The live voice has it too (+8 to +11 dB re the vowels, depends on the noise
  seed). In C it is +14 to +22 dB. For this reason C has a crest factor of 21.7 dB and a raw peak of 1.07 in prompt a0022 (over the limits). The samples do not
  contain "t b": their crest factor is 17.6 dB or lower, and no sample clips.
- A has a crest factor of 20.7 dB at a /ch/ (the known hiss fault). A2, B, D and E: 17.5 dB or lower on the 30 prompts.
- A final /t/ ("it", "late") has a strong separate release in all versions. US men often have no release there (not measured here).
- In the spectrograms and pitch tracks: no jumps, no buzz lines. The pitch of B and E has a fine roughness, as planned. It can sound hoarse.

## Not done

No test of B, C and D with the word judges, no telephone sound, no other voices, no fit, no change of the slow rate, F4 or the closures of /t k g d/ in other
places, no `tools/check.mjs` run. The settings were tuned on 10 to 20 of the same 30 prompts.

## Run

    python3 scripts/settings.py                         # settings.json
    ./run.sh <work dir> <items.json>                    # render, measure, two judges, UTMOS22 (12 minutes)
    python3 scripts/wer.py judges.jsonl <items.json>
    node scripts/render.mjs clips.json <dir>/E settings.json E      # then scripts/mix.py, scripts/look.py

`items.json` = the first 30 entries of `../men-20261222/sentences.json`.
