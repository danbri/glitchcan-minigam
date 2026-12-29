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
