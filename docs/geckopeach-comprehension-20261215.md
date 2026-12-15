# Geckopeach: why a listener understands no sentence (forensic comparison, 2026-12-15)

Owner, 2026-12-15, by ear: "I have not yet understood a single sentence." Whisper small.en gives Geckopeach man a
clean sentence word error rate (WER) near 55%, eSpeak NG 9-10%, real speech 4-5%. This record looks for GROSS faults
that a mean score hides. It changes no code in `geckopeach/src/`. Each finding has a measurement and, where possible,
a test of the cause.

- Live demo: https://danbri.github.io/glitchcan-minigam/geckopeach/
- Bench (same clips from each engine): https://danbri.github.io/glitchcan-minigam/geckopeach/bench.html
- Design record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-20261215.md
- Skill: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/skills/geckopeach/SKILL.md
- Pictures of this record: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/comprehension-20261215

## Material

- Geckopeach man: `node geckopeach/tools/render.mjs "<text>" out.wav man`, master 0b753704, live-page defaults
  (not `data/knobs-man.json`). 48 kHz, seed 7.
- eSpeak NG: `espeak-ng -v en-us -w`, 22.05 kHz.
- Real male speaker: no recording of the three Harvard sentences was reachable (the Open Speech Repository host is not
  allowed by this network). Used CMU ARCTIC bdl (`MikhailT/cmu-arctic` on huggingface.co, MIT), sentences a0001-a0010,
  and the same ten sentences from Geckopeach and eSpeak NG. Audio is not committed.
- Browser path: headless Chromium (Playwright), `GeckoPeach.create({ context: new OfflineAudioContext(...) })`, the
  real `src/geckopeach.js` and `src/worklet.js`, at 48 kHz and 44.1 kHz; once with the page chain (worklet, gain 5,
  DynamicsCompressor, destination) and once with the worklet straight to the destination.
- Phone times: Geckopeach from its own score; eSpeak NG and the real speaker by PocketSphinx forced alignment with the
  planner's phones (the method of `tools/ceiling-ref.py`; 9 of 10 real and 8 of 20 eSpeak sentences aligned fully).
- Formants and voicing: Praat (parselmouth), Burg, 5 formants to 5 kHz.
- Whisper: `tools/whisper-score.py` API (small.en, beam 5, temperature 0). Set: Harvard list 1 (10) + ARCTIC a0001-a0010
  (10) = 20 sentences, 189 words. With 20 sentences, a paired difference smaller than about 7 points is noise.

## Pictures

Spectrograms 0-8 kHz (16 kHz sample rate for all), Praat F1 (red), F2 (orange), F3 (blue) on voiced frames, phone
labels, and the level envelope under each (black: full band; green: below 1 kHz).

| Sentence | Picture |
|---|---|
| The birch canoe slid on the smooth planks. | [h1.png](../geckopeach/research/comprehension-20261215/h1.png) |
| Glue the sheet to the dark blue background. | [h2.png](../geckopeach/research/comprehension-20261215/h2.png) |
| It's easy to tell the depth of a well. | [h3.png](../geckopeach/research/comprehension-20261215/h3.png) |
| For the twentieth time that evening the two men shook hands. (ARCTIC a0003, with the real speaker) | [a3.png](../geckopeach/research/comprehension-20261215/a3.png) |
| Will we ever forget it. (ARCTIC a0005, with the real speaker) | [a5.png](../geckopeach/research/comprehension-20261215/a5.png) |
| "birch canoe sl", 0-12 kHz, Geckopeach 48 kHz against eSpeak NG | [h1-zoom-stops.png](../geckopeach/research/comprehension-20261215/h1-zoom-stops.png) |
| Level per phone class; modulation spectrum; browser output against the worklet output | [summary.png](../geckopeach/research/comprehension-20261215/summary.png) |

![a0003: Geckopeach, eSpeak NG, real speaker](../geckopeach/research/comprehension-20261215/a3.png)

![birch canoe, zoom](../geckopeach/research/comprehension-20261215/h1-zoom-stops.png)

![summary](../geckopeach/research/comprehension-20261215/summary.png)

## The whole-signal tests

| Whisper small.en WER, 20 sentences | Geckopeach man | eSpeak NG | real (10 ARCTIC) |
|---|---|---|---|
| clean | 53.5% | 10.0% | 4.4% |
| "mumble test": low-pass 1 kHz (8th-order Butterworth) | 112.9% | 82.4% | 12.1% |
| "vowel-only": consonant segments set to silence (5 ms ramps); paired subsets | 87.2% (same 9 as real) | 245.8% (8 aligned) | 39.5% (9) |

- Below 1 kHz, the real speaker keeps almost all words (12%). eSpeak NG loses most; Geckopeach loses all (Whisper
  invents a sentence: "While the plan takes time, let's rename the crewman for parameters."). So the low band of
  Geckopeach (voicing, F1, the level contour, nasal murmurs) carries no word information.
- With the consonants removed, the real speaker's vowels still give 60% of the words: their edges carry the
  consonant transitions. Geckopeach's vowels give 13% ("Vah-vah-veh-e-e-e..."). The eSpeak NG number is not usable
  (its alignment is poor and its silences are hard edges).
- Envelope modulation is NOT the fault. Modulation index 3-8 Hz (Hilbert envelope, 30 Hz low-pass, active span):
  Geckopeach 0.72-0.80, eSpeak NG 0.82-0.99, real 0.55-0.60. Under 1 kHz: Geckopeach 0.73-0.84, real 0.58-0.63. The
  syllable rate is not the fault either: a0003 spans 3.36 s from Geckopeach and 3.37 s from the real speaker
  (Geckopeach 3.6-5.1 syllables per second, 11 phones per second). Geckopeach has as much modulation as real speech, in
  the wrong places: deep digital silences at voiceless stops, and flat blocks over voiced consonants (finding 4).

## Findings, ranked by likely effect on a human listener

### 1. The live page clips every sentence by 6-10 dB (human only; Whisper does not hear it)

`src/geckopeach.js` sends the worklet through a gain of 5 and a DynamicsCompressor (threshold -6 dB, ratio 12, knee,
attack and release left at the defaults 30 dB, 3 ms, 250 ms). Measured in Chromium:

- The worklet peaks at 0.40-0.84 (20 sentences). After the gain and the compressor, the peaks are 1.88-3.32, and 1.3%
  to 3.1% of all samples are beyond +-1. The destination clips them (right panel of summary.png).
- The compressor is not a limiter with the default 30 dB knee: a sine at 0 dBFS RMS comes out with peak 1.35, at
  +6 dBFS with peak 2.33, at +12 dBFS with peak 3.54.
- The voiced parts are the loudest, so the clipping is on the vowels: a buzz on every stressed syllable.
- Whisper does not change (clipped page output 52.9% against 53.5%): it is a fault for people, not for the metric.
- The bench MP3s are normalised Node renders: this fault is on the live demo page only.

Fix: remove the gain of 5 (or use about 1.1, since the raw peak is under 0.85), and use a real limiter: knee 0,
threshold -3 dB, ratio 20, attack 0.001 s; or no compressor. Test: the same OfflineAudioContext render, peak under 1.

### 2. /s/ and /f/ noise is above 12 kHz; /z/ and /jh/ have no noise

Share of segment power per band, Geckopeach man, 48 kHz render, middle 60% of each segment:

| Phone | n | 0-2 kHz | 2-4 | 4-8 | 8-12 | 12-24 | centroid |
|---|---|---|---|---|---|---|---|
| S | 31 | 0.1% | 0.0% | 11.8% | 0.8% | 85.2% | 14.3 kHz |
| F | 11 | 0.5% | 1.8% | 9.0% | 16.6% | 70.2% | 15.3 kHz |
| SH | 4 | 26.6% | 17.2% | 1.5% | 15.0% | 18.8% | 6.9 kHz |
| Z | 18 | 99.3% | 0.1% | 0.2% | 0.0% | 0.2% | 0.4 kHz |
| JH | 6 | 100% | 0 | 0 | 0 | 0 | 0.2 kHz |

A male /s/ has its main peak at 4-8 kHz (the skill's own target: centroid 5.5-7 kHz). Geckopeach puts 85% of the /s/
power above 12 kHz, where adult hearing is weak and where phone speakers, Bluetooth codecs and MP3 encoders cut. A
listener hears a faint high tick, or nothing. Whisper only sees 0-8 kHz, where the /s/ level (-16 dB re loudest
segment) is normal: so the metric does not show this fault. Cause: the source is white noise low-passed at the place's
corner (`sHz` 10 kHz, `fHz` 9 kHz) and then differentiated (+6 dB per octave), so the spectrum rises up to the corner and
stays high to 24 kHz; the 1D tube gives no front-cavity resonance near 5 kHz. /z/ and /jh/: the voiced fricatives get
almost no noise under voicing (99-100% of their power is below 2 kHz), so they are heard as vowels or /n/-like murmurs.

Fix: a band-pass on the sibilant source at the front-cavity resonance (/s/ 4.5-7 kHz, /sh/ 2.5-4 kHz) and a steep
low-pass at about 10 kHz on all frication; noise for voiced fricatives, modulated by the glottal flow (mixed source);
`CONS_KNOB_RANGES.sHz` to about [4000, 8000]. Measure the 2-10 kHz share, not the 0-24 kHz centroid.

### 3. Aspiration is taken out of the vowel; stops are silent holes with tonal bursts

- The planner starts aspiration at the vowel's start time and voicing `vot` (65 ms) later
  (`src/planner.js`, the onset branch of stops). The vowel does not get longer. Of 40 vowels after /p t k/, 9 are less
  than 50% voiced (Praat). "canoe": the first vowel is 74 ms planned, 8% voiced (7 ms): the syllable is gone. Whisper
  heard "The bird can also eat on its own planks." and "The bird knows I don't have small plans."
- The aspiration is quiet: mean level -25 to -34 dB re the loudest frame (real speaker -14 to -24 dB; eSpeak NG -6 to
  -27 dB).
- Closures are digital silence: -61 to -110 dB (real speaker -23 to -63 dB, room noise and voice bar). The sentence
  is cut into blocks.
- The /k/ release in "canoe" is a narrow rising whistle (1.5 to 5 kHz in 40 ms), not a broadband burst (zoom
  picture). The /tʃ/ of "birch" has almost no frication (second half -22 dB; eSpeak NG has 100 ms of loud noise).

Test (scratch copy of src, not committed): vowel duration plus `vot` after an aspirated stop, 20 ms after an
unaspirated one (variant A). Then 0 of 40 vowels are below 50% voiced (median 74.5%). Whisper 55.3% against 53.5%
(+3.1 +- 7.1, noise). Keep it for the listener, not for the metric.

Fix: add VOT to the time line, not to the vowel; aspiration about 10 dB louder (real level); a broadband burst at the
release; a noise floor near -50 dB in closures; a measured /tʃ/ (closure then 60-80 ms of /sh/ noise).

### 4. Voiced stretches have no consonant dips

- Median segment level re the loudest segment (5 sentences): vowels -1.5 dB; /v dh z/ -4.7 dB (real -10.6, eSpeak NG
  -16.7); nasals -7.3 (real -4.6); /l r w y/ -2.0 (real -3.5). Over 20 sentences: DH -4.3, Z -5.0, V -9.9 dB
  (second half of the segment). "Glue the", "of a well", "the twentieth time that" are one flat block (pictures h2, h3, a3).
- /dh/ is 41-50 ms long and never reaches its constriction: narrowest area 0.07-0.15 cm^2 (median 0.072), while /s z v f/
  reach 0.03-0.04 cm^2. A critically damped articulator needs 3.36/omega to go from 10% to 90%: tongue tip 48 ms
  (`OMEGA.tipDeg` 70), body 70 ms, lips 56 ms, vowel modes 105 ms, velum 129 ms (`src/articulators.js`). A segment
  shorter than its articulator's rise time does not get its target.
- Tests (scratch, 20 sentences): voiced-fricative voicing 0.8 to 0.4 (variant C) moves /dh v z/ to -11 to -13 dB;
  Whisper 52.4% (-1.6 +- 3.9). Consonant articulators 1.5 times faster (variant B): 58.8% (+5.5 +- 6.1). Signal surgery
  /v dh z/ -10 dB: 63.5% (+11.4 +- 5.0, worse). A+B+C together: 48.8% (-5.2 +- 6.8). So a lower level alone is not the
  cue: without noise in them (finding 2), quieter /v dh z/ are only gaps.

Fix: make voiced fricatives with noise and lower voicing together (with finding 2); lead the /dh/ constriction by
`closureLead` as for stops, and give /dh/ at least 55-60 ms; check the narrowest area per consonant (scratch script in
this record's method) after each change.

### 5. Every vowel is equally loud

All vowels are within about 1.5 dB of the loudest segment (median -1.5 dB; eSpeak NG -4.5 dB, real -4.4 dB with a
wider spread). Vowels of function words are as loud as content vowels: -1.0 against -1.5 dB (eSpeak NG -5.5 against
-3.5 dB). Stress and rhythm then come from pitch and length only. Whisper does not change when function-word vowels
are 6 dB lower (52.9%), so this is a naturalness and rhythm fault for the listener, ranked last.

Fix: a per-syllable level target from stress (lung pressure or voicing gain): unstressed -4 to -6 dB, function words
-6 dB, with a slightly laxer Rd.

## Checked and not a gross fault

| Check | Result |
|---|---|
| Worklet against Node render | Same engine code; raw browser output peak 0.48 against 0.46 (h1), 3-8 Hz modulation index within 0.03 (the worklet uses a random noise seed, so samples differ). Only the page chain (finding 1) differs. |
| 44.1 kHz audio context | 40 tract sections (15.87 cm) against 43 (15.68 cm); vowels are trained at 48 kHz only. Whisper 61.2% against 53.5% (20 sentences; about the noise level). Not resolved; render at a fixed internal rate if a device runs 44.1 kHz. |
| Vowel targets | Mid-vowel F1/F2 of long vowels within about 10% of the trained targets; F2 spread over 49 vowels sd 379 Hz (real 387, eSpeak NG 321). Short vowels after stops miss (finding 3). |
| Speaking rate, durations | See "whole-signal tests". |
| DC, tails, clicks | DC under 1e-7 of full scale; tails 40-75 ms above -50 dB after the last segment; sample steps above 20 times the local median occur only at stop releases (bursts). |
| Energy balance | 4-8 kHz share of total power (22.05 kHz): Geckopeach -20.2 dB, eSpeak NG -18.5 dB, real -18.9 dB (but see finding 2 above 12 kHz). |
| g2p phones | Correct for all 20 sentences checked ("it's" IH T S, "easy" IY Z IY, "twentieth" T W EH N T IY AH TH). "the" keeps full AH (weak forms are off by default). |

## Method notes (for the next session)

- All analysis scripts ran from the scratchpad (not committed). The steps: render (Node, eSpeak NG, browser through
  Playwright and `OfflineAudioContext`; post the `play` message, wait 300 ms, then `startRendering`), align (PocketSphinx
  JSGF pass with optional pauses, then `set_alignment`), measure (segment RMS re loudest segment; Praat formants and
  voicing; per-band power), degrade and score (`whisper-score.py` API, `transcribe_many`, jobs 2).
- `node --input-type=module` with `new Engine(48000, VOICES.man)` and a loop over `render(32 samples)` gives
  `engine.areas` per control block: the narrowest-area check of finding 4.
- The machine was shared (load 13-22): 237 Whisper decodes took about 40 minutes at nice 10, 2 jobs.
