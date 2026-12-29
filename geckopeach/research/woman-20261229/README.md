# A melody and rhythm of her own for the woman (started 29 December 2026, 15:10 UTC)

Branch `wip/geckospeach-woman`, from `wip/geckospeach-identity` (bfc053aa0). M measured, R read, I inferred, N not tested. **No person has judged these voices. Computer scores do not prove a good voice.** No training in this work.

Sections 1 to 4 were written and pushed before any number of this work.

## 1. The question
The woman of `../identity-20261229/README.md` has the body of a woman, but the times, the melody and the movements of the synthetic man am_michael. Does she become better with times and melody that a small network learned from Kokoro's synthetic woman af_heart (Kokoro-82M, Apache 2.0)?
The network exists: `../training-20261228/net/rhythm-g96heart-1-leg3.json` (50,562 sentences, 31.6 hours, no text of a listening test).

## 2. What the other networks must see (plan)
The picture network and the mouth network learned from am_michael only: his times, and his pitch round 98 Hz. So:
- the folds get her melody, at her pitch;
- the networks see the **same melody, moved to his middle pitch**. If her range is larger than his, it is also made smaller, to his range. His and her ranges come from the labels of the training (af_heart and am_michael, other sentences than the tests);
- the times, pauses and the loudness of the vowels are hers. The usual loudness of each kind of vowel stays his, because the networks know only his;
- the other three persons do not change.

I test the other ways on the 20 dev sentences: the networks see her real pitch; her melody only moved; moved and made smaller; his own melody at her times (then the folds alone have her melody). Measure for the choice: loudness against the present woman, F1 to F3, and how far the pictures are from those with an input that he could have said.

## 3. Forms (three at most)
| form | what |
|---|---|
| `today` | the woman of the identity record |
| `melody` | the same body, times and melody from af_heart |
| `vowels` | `melody`, and a rule for the back and central vowels: the tongue farther to the front, or the lips more open, only as much as F2 of slt and clb (mean of both) asks for. If a wrong colour stays after that, a gentle fixed filter (at most 3 dB). Built only if the cause can be measured |

The numbers of the rule are chosen on the 20 dev sentences (`../text-20261229/scripts/dev.json`). The tables use the 30 texts of the live record. The nine listening texts choose nothing.

## 4. Measures, forecasts and limits (before any number)
Methods: `../identity-20261229/scripts/` (formants, pitch, colour, likeness, words). New: times and melody against af_heart, who says the same texts (Kokoro on this machine, only as a reference).

| | forecast (I) | good enough | stop |
|---|---|---|---|
| present, lower, higher: samples against bfc053aa0 | all sha256 equal | all equal | one is different |
| median pitch | 190 Hz | 180 to 215 Hz | |
| spread of the melody, semitones | 2.6. af_heart is probably livelier than slt and clb (1.9) | within 0.4 of af_heart herself on the same texts | over 3.5 |
| fall at the end of a statement (last 0.2 s with voice against the middle of the sentence) | within 1 semitone of af_heart | within 1.5 | she rises where af_heart falls in more than 4 of 30 texts |
| times: error of ln length of each sound against af_heart, one common factor taken away | 0.17, today's woman 0.24 | smaller than today's woman | not smaller |
| length of all speech against af_heart | 1.00 | 0.95 to 1.05 | |
| F2 against the mean of slt and clb, mean size over the vowels (today 14.6 %) | `melody` 14, `vowels` 8 | `vowels` 9 % or less, F1 and F3 not worse by more than 1 point | `vowels` over 12 %: the form is dropped |
| likeness: mean to the women less mean to the men (today 0.06, 0.02, 0.02) | +0.02 more | higher than today in all three models | lower in all three |
| likeness to am_michael (today 0.12, 0.29, 0.13) | 0.05 lower | not higher | |
| likeness to af_heart | 0.2 | not over the highest value of two different ARCTIC women (0.53, 0.52, 0.45): she is another person than her teacher | over it in two models |
| likeness to each of the ten ARCTIC speakers | under 0.35 | the same limit | |
| wrong words of 430, each recogniser (today 20 and 16) | 2 more | 4 more | 13 more |
| clicks; values not finite | 0; 0 | 0; 0 | any |
| clips | -23 LUFS | within 0.5 after the mp3 coder | |
| more data for the page, gzip | 300 kB | under 400 kB, and only when the woman speaks | |
| first sound: next presses, text there for a second / at once | 80 / 250 ms | as the other persons, under 300 ms | |
| page checks | all pass | all pass | |

My forecast for the ear (I): the sentences sound more like a woman, because the melody and the pauses fit. The vowels O and U and the smooth voice still say "machine". She will not yet be good enough for Ana.

## 5. Clips
`clips/<text>-<form>.mp3`; text = k1 to k6, t1, t6, p1; form = section 3; folds = `breath` for all. -23 LUFS before the mp3 coder.
**First clips: commit 077b9313e** (`today` and `melody`; branch `wip/geckospeach-woman`).
