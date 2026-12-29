# The folds of the trained woman (started 29 December 2026, 20:44 UTC)

Branch `wip/geckospeach-womanfolds`, from `wip/geckospeach-womanmouth` (1fb224642). M measured, R read, I inferred, N not tested. **No person has judged the new forms. Computer scores do not prove a good voice.** No training in this work.

Sections 1 to 4 were written and pushed before any number of this work.

## 1. The question
"Woman, trained" (form `away`, live in `snapshots/people-live-4`) is too regular (R, `../woman-mouth-20261229/README.md`): harmonics to noise 16.3 to 16.5 dB, her teacher af_heart 13.9; change of the period 1.3 %, af_heart 2.2 %; 5 dB too little irregular voice from 100 Hz to 1 kHz. Her stops P T K B D G are 2 to 5 dB too weak over 600 Hz, and SH is 3 dB too strong.
**What form has the irregular part of a woman's voice, and can small rules give it to her?** More white noise alone sounds hoarse, more random periods alone sound rough. So the form must fit, not only the amount.

## 2. Plan
1. **Measure** af_heart (the 20 dev sentences and 60 others of her 492) and two real women of CMU ARCTIC, slt and clb, with one method. An earlier record found that Kokoro is less regular under 1 kHz than real persons; so the three women together give the range. The irregular part against: the loudness of the voice, its pitch, the place in the voiced part and in the sentence, the band (100 Hz to 8 kHz), the time in the period, and the distance in periods (1, 3, 10: fast change or slow drift). Creak at the end of sentences.
2. **Repair** with rules for her only, in `new-voice.js` (page side) or in the folds of the core, with numbers in her data or in `PEOPLE`. Choice on the 20 dev sentences.
3. **Stops and SH:** the number `hiss` of a person, taken as it is from `wip/geckospeach-woman3`, or numbers for the release.
4. **Test one time** on 30 new texts, `scripts/new-texts.json`, written before any sound. Then clips.

## 3. Forms
`away`: as live, folds `breath`. `air`: the repair. `creak`: a second form, only if the measurement shows a second good way (for example rough voice at the end of a sentence). At most these two.

## 4. Measures, forecasts and limits (before any number)
One method for all voices (`scripts/irregular.py`, from `../pulse-20261229/scripts/regular.py`, with limits for the pitch of a woman; tested first on made vowels with known values).

| on the 30 new texts, folds of the page | `away` (R) | forecast (I) | good enough | stop |
|---|---|---|---|---|
| harmonics to noise (Praat), dB | 16.5 | 14.5 | 13 to 15.5 | under 12.5: hoarse |
| change of the period (Praat), % | 1.3 | 1.9 | 1.6 to 2.4 | over 2.6: rough |
| irregular over regular part, five bands x four steps of loudness: mean size of the difference to af_heart, dB | about 4 | 2 | 2.5 or less, and better than `away` | not better than `away` |
| the same, one cell: more irregular than each of the three women | | none by more than 1 dB | none by more than 2 dB | one by more than 4 dB |
| change of the period at equal loudness | | inside the three women | not over 1.2 times the largest woman | over 1.5 times |
| slow drift: change over 10 periods | | inside | 0.7 of the smallest to 1.3 of the largest woman | |
| `beat`: how the noise over 1 kHz follows the pulses | | inside | not under 0.8 of the smallest | |
| P T K B D G, 0.6 to 7.5 kHz, against the vowels: difference to af_heart | -2 to -5 | -1 to +1 | mean within 1.5 dB, each within 3 | one worse than before by 2 |
| SH; S; Z; CH, JH | +3 (SH) | within 1.5 | each within 3, SH within 2 | over 6 |
| colour, 14 bands, from af_heart, dB | 1.1 | 1.1 | 1.4 or less | 2.0 |
| wrong words, small.en and Parakeet | | the same | not more than 4 over `away` in each | 8 more |
| likeness to each of ten ARCTIC readers, three models, with a range | 0.24 0.30 0.12 | the same | 0.35 or less, also the upper end of the range | value over 0.35 |
| clicks; values not finite | 0; 0 | 0; 0 | 0; 0 | any |
| loudness of the clips, LUFS | -23 | | within 0.5 | |
| other persons and `away` | | the same samples | sha256 equal | one different |
| page: all persons, first sound, Stop | | under 200 ms | under 300 ms, no errors | |

**Forecasts for the form (I):** the irregular part grows when the voice is weak (as in the men); it is not flat noise: under 1 kHz it comes mostly from the changes of the pulses, over 2 kHz from breath that beats; af_heart creaks in the last 0.1 to 0.2 s of a sentence. If the irregular part under 1 kHz does not grow with the number of the harmonic, it is not the period: then it is breath or a change of the strength.
**For the ear (I):** nobody can say from these numbers if it is better. An earlier test with the man gave a machine judge a small dislike of uneven pulses.

## 5. Clips
`clips/<text>-<form>.mp3`; text = k1 to k6, t1, t6, p1; folds = `breath`; -23.5 to -23.4 LUFS; mp3, 96 kbit/s. Text to speech.
- `away`: as live (byte for byte the clip of the record before).
- `air`, **first form**: small changes of the pulses and more breath where the voice is weak, starts or ends.
- `creak`, **first form**: the same, and slow single pulses at the end of some sentences, as af_heart has.
**First clips: commit ae92b1b72.** The stops and SH are not yet repaired in these first clips. The final clips will take their place.

## 6. The irregular part of a woman's voice (M; `scripts/irregular.py`, `data/people.json`)
**The method** (made vowels with known values, `data/method-test.json`): period changes of 1 and 2 % read 0.85 and 1.63 %; strength changes of 1 dB read 1.02 dB; noise at -10 dB reads -9.5 to -14.5 dB in the bands. Noise at -10 dB alone also reads as a period change of 0.9 %. So the two are not independent. In the band over 2 kHz a moving vowel without noise already reads -16 to -12 dB.

af_heart: 60 sentences; slt and clb: 60 sentences each; `away`: 20 dev sentences. Irregular over regular part, dB (larger = less regular), by loudness against the loud part of the sentence:

| loudness, dB | voice | 0.1-0.5 | 0.5-1 | 1-2 | 2-4 | 4-7.5 kHz | period change from pulse to pulse, % |
|---|---|---|---|---|---|---|---|
| over -4 | af_heart / slt / clb | -22 / -27 / -30 | -13 / -19 / -19 | -7 / -11 / -12 | -2 / -3 / -6 | 2 / 2 / -1 | 0.45 / 0.34 / 0.26 |
| | `away` | -23 | -15 | -10 | -5 | 3 | 0.26 |
| -4 to -8 | af_heart / slt / clb | -19 / -24 / -27 | -11 / -16 / -16 | -5 / -8 / -9 | -1 / -1 / -3 | 3 / 3 / 2 | 0.66 / 0.54 / 0.43 |
| | `away` | -21 | -14 | -9 | **-5** | 4 | **0.32** |
| -8 to -12 | af_heart / slt / clb | -14 / -18 / -21 | -5 / -10 / -10 | 1 / 0 / -2 | 2 / 3 / 2 | 4 / 4 / 4 | 1.8 / 1.0 / 1.0 |
| | `away` | -16 | -10 | **-6** | **-1** | 5 | **0.6** |
| -12 to -18 | af_heart / slt / clb | -12 / -15 / -15 | 1 / -2 / -1 | 4 / 4 / 3 | 5 / 5 / 5 | 5 / 5 / 5 | 3.8 / 2.2 / 1.9 |
| | `away` | -12 | **-5** | **-1** | **3** | 5 | **1.2** |

1. **In the loud middle of a vowel she is not too regular.** `away` lies between af_heart and the two real women. "Too regular by 2.6 dB" (harmonics to noise) compares with af_heart alone: slt has 18.5 and clb 23.0 dB, `away` 16.4, af_heart 13.4 (M, Praat, the same method). So more noise everywhere would be wrong.
2. **She is too regular where a voice is weak, starts or ends** (first and last 40 ms of a voiced part: 4 to 6 dB from 0.5 to 4 kHz). There all three women lose the clear pulse, and she does not.
3. **It is not only the period.** Under 0.5 kHz she is right already. A period change alone grows with the square of the frequency; the lack is largest from 0.5 to 4 kHz. So a part is breath of folds that do not close well (I).
4. **Pitch** makes almost no difference (1 to 2 dB between low and high).
5. **Slow drift:** over 3 pulses `away` has 0.6 % in loud and 1.6 % in weak voice; the women 0.5 to 0.9 and 3.3 to 4.3 %. Over 10 pulses the melody hides it.
6. **In the period:** the noise of all women beats with the pulses (0.4 to 0.7). `away` too, but in weak voice her noise over 4 kHz is flat (0.23; women 0.39 to 0.53).
7. **Creak:** af_heart has no clear pitch in the last 0.2 s of the voice in 7 of 10 frames; slt and clb almost always have one (0 to 13 %). In a picture of the waves these are single pulses with silence between them. In 411 sentences with a full stop, 55 % have more than 50 ms of it (middle length of all 74 ms; a quarter over 144 ms). The time from pulse to pulse goes from about 11 to 18 ms and changes by 28 % (standard deviation); a pulse is 13 to 17 dB under the loudest one. It comes where the melody is low; at a comma only 12 %. `away` has a weak hash there.

## 7. The repair (JavaScript, `new-voice.js`; the audio thread is unchanged)
All numbers stand in the person (`pulses`, `leak`, `creak`, `hiss`), so nobody else changes.
- **Pulses** (class `Uneven`, which the man has as a choice): 0.2 % in loud voice, ten times as much for 18 dB less, at most 3 %, and a slow change that grows in the same way. Beside a sound without voice the pulses change as if the voice was 6 dB weaker.
- **`leak`**: weak folds do not close, so more air goes through: up to 12, 15, 11 and 2 dB more breath in the bands round 0.8, 1.8, 3 and over 5 kHz. Nothing in loud voice. The same in 45 ms beside a sound without voice, where the folds go apart. The breath still beats with the pulses (`full`: also in weak voice).
- **`creak`**: at the end of a sentence some pulses of the plan sound louder and the ones between them are silent. The length comes by chance from the measured lengths, and only a low melody lets it start. The same text always gives the same sound.
- **`hiss`** (from `wip/geckospeach-woman3`, new: `'T-'` = a T with no vowel, L, R, W or Y after it).
