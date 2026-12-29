# The woman gets her own mouth (started 29 December 2026, 18:55 UTC)

Branch `wip/geckospeach-womanmouth`, from `wip/geckospeach-woman2` (ba5fa7bc5). M measured, R read, I inferred, N not tested. **No person has judged these voices. Computer scores do not prove a good voice.**

Sections 1 to 4 were written and pushed before any number of this work.

## 1. The question
In the text to speech of the woman the mouth, the tube and the folds are the largest loss (R, `../woman-picture-20261229/`, section 6: 3.1 of 3.9 dB). The mouth network is `hear-0`. It learned from ten persons of CMU ARCTIC and never heard the woman that it must copy: af_heart, a synthetic voice of Kokoro (Apache 2.0). How much of the loss goes away when it hears 24 minutes of her?

## 2. Plan
1. **Speech:** the same 492 sentences as for her picture network (labels of the rhythm training, Common Voice, CC0), made again with Kokoro, and now the sound is kept (not in the repository). `no-test-text.py` checks again that no text of a test and no listening text is in it. 20 sentences (ids `h`) stay out.
2. **Start:** `hear-0`, part 3 (`sound/hear-0/leg-3/net/hear.npz` of `ml/geckospeach-results`), better than part 2, which was used until now.
3. **Tube:** the form `picture` (39 sections) has all four formants 5 to 6 % under those of af_heart (calculated now from the old `measures.json`: ratios 0.94 0.95 0.94 0.94). So about 36.7 sections should fit her (I). I choose on the 20 dev sentences, before the training: person clb or slt, 36 to 39 sections, smallest distance to her sound. If two are less than 0.05 dB apart, I take the one nearer to 36.7.
4. **The one training:** `../text-20261229/scripts/voice.py`, one person (`heart`), one seed, 20 steps first as a test for values that are not finite, then the same state goes on; 45 minutes at most in total (limit of the task: 60). Losses, engine and rates as for the man (`hear1`). No second training, whatever the result is.
5. **The new speaker beside the ten:** the result is put in a file of eleven persons (`hear-heart.npz`): the weights of the network are the new ones, the ten persons keep their old conditions. The ten are not trained again, so they can become worse; I do not use them alone, only perhaps in a mix.
6. **Voice:** the engine of the page, her times and melody, her picture network, folds `breath` for the clips and `soft` for the tables, as before.

## 3. Forms
| form | picture | mouth | person |
|---|---|---|---|
| `picture` | af_heart | `hear-0` part 2, as clb, 39 sections | for comparison, byte for byte the clip of the record before |
| **`mouth`** | af_heart | `hear-0` part 3 + 24 minutes of af_heart | `heart`, tube of the choice above |
| `away` | af_heart | the same | only if `mouth` is near to a real reader (over 0.35 in one of the three models **and** over the value that af_heart herself has to that reader by more than 0.05): one body or one mix, chosen on the 20 dev sentences |

af_heart is a synthetic voice with a free licence. So the voice may be near to her; I report it.

## 4. Measures, forecasts and limits (before any number)
Methods and texts: those of the record before. The nine listening texts and the 15 texts of `chain.py` choose nothing.

| | now (R) | forecast (I) | good enough | stop |
|---|---|---|---|---|
| first 20 steps: values not finite | | 0 | 0 | any: no training |
| distance to her own sound, 20 dev sentences, Python engine | 2.8 | 1.6 | 1.9 or less | |
| **distance to her own sound, 15 texts, engine of the page, pulses of the recording** | 3.06 | 1.8 | 2.1 or less | over 2.6: the engine is the limit for her |
| the same, pulses by rule | 3.24 | 2.1 | 2.4 or less | |
| **picture from text = text to speech at her times** | 3.91 | 2.9 | 3.2 or less | not under 3.7: the training was useless |
| F1, F2, F3 against af_heart, % (30 texts) | 10.2 6.1 6.6 | 8, 5, 3 | 9, 6, 4 | F2 over 9 |
| F2 against the mean of slt and clb, % | 7.7 | 8 | not over af_heart's own 9.1 | over 13 |
| level of S / SH against the vowels, dB | -10.0 / -5.9 (af_heart -12.3 / -5.6) | -11.5 / -5.5 | each within 3 dB of af_heart | one over 6 dB |
| colour, 14 bands, against af_heart, dB | 1.07 | 0.8 | 1.1 | 2.5 |
| wrong words of 430, Whisper small.en / Parakeet | 17 / 15 | 16 / 14 | 21 / 19 | 30 / 28 |
| likeness to clb, three models | 0.50 0.62 0.43 | 0.25 0.40 0.15 | 0.35 or less | |
| likeness, highest of the ten ARCTIC readers | 0.50 0.62 0.43 | 0.32 0.50 0.28 | 0.35 or less in all three; but af_heart herself has 0.29 0.49 0.26 (ljm), so TitaNet will probably miss it | then the form `away` |
| likeness to af_heart | 0.31 0.40 0.19 | 0.65 0.80 0.60 | no limit | |
| women less men | 0.24 0.19 0.20 | 0.18 0.13 0.10 | 0.08 0.06 0.03 or more | |
| harmonics to noise, `breath`, dB | 17.2 (af_heart 12.8) | 16.5 | 16 or less | |
| clicks; values not finite in the sounds | 0; 0 | 0; 0 | 0; 0 | any |
| loudness of the clips | -23 LUFS | | within 0.5 | |

My forecast for the ear (I): clearer vowels and hisses, nearer to af_heart than `picture`, and the same too regular voice, because the folds do not change.

## 5. Clips
`clips/<text>-<form>.mp3`; text = k1 to k6, t1, t6, p1; folds = `breath`; -23 LUFS before the mp3 coder, 96 kbit/s.
**The clips `mouth` and `picture`: commit 1f5f8b31c** (branch `wip/geckospeach-womanmouth`). Text to speech: no sound, label or weight of Kokoro is in the path (the networks learned from Kokoro).
First look: `early`, commit 18dca9e1a, the state of the one training after 7 minutes (750 steps); `mouth` is the end of the same training and took its place.
First numbers of `early`, 15 texts of `chain.py` (M): her own sound 1.94 dB (`picture` 3.06), text to speech at her times 3.01 dB (`picture` 3.91).

## 6. The tube (M, 20 dev sentences, no training; `scripts/tube.py`, `data/tube.json`)
`hear-0` part 3 hears her own sound. Distance to it, dB (standard error 0.04 to 0.07), all values finite:

| sections | 39 | 38 | 37 | 36 |
|---|---|---|---|---|
| as clb (in the training of `hear-0`: 38 sections) | 2.78 | 2.60 | 2.70 | 3.09 |
| as slt (36 sections) | 3.59 | 3.08 | 2.66 | **2.47** |

Chosen by the rule of section 2: **start as slt, 36 sections** (`length` 0.75 of the 48 sections of the page). Each person is best with the tube that she had in the training, so this table does not measure the length of af_heart alone. The estimate from the formants (36.7) agrees with 36.

## 7. Notes of the training
- Speech: 492 sentences, 24.5 minutes; 489 of them (24.3 minutes) have a plan of the mouth and are used. No text of a test in it (65 texts: nothing in common, not even five words in a row).
- Test of 20 steps (19:06 UTC): no value that is not finite; the loss on the dev sentences falls from 3.41 to 3.33. The same state goes on.
