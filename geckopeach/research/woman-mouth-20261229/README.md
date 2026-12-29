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
**`away`: commit a0e250cdd.** The same networks in another body (section 9). `scripts/forms.json` has the numbers of the forms.
First numbers of `early`, 15 texts of `chain.py` (M): her own sound 1.94 dB (`picture` 3.06), text to speech at her times 3.01 dB (`picture` 3.91).

## 6. The tube (M, 20 dev sentences, no training; `scripts/tube.py`, `data/tube.json`)
`hear-0` part 3 hears her own sound. Distance to it, dB (standard error 0.04 to 0.07), all values finite:

| sections | 39 | 38 | 37 | 36 |
|---|---|---|---|---|
| as clb (in the training of `hear-0`: 38 sections) | 2.78 | 2.60 | 2.70 | 3.09 |
| as slt (36 sections) | 3.59 | 3.08 | 2.66 | **2.47** |

Chosen by the rule of section 2: **start as slt, 36 sections** (`length` 0.75 of the 48 sections of the page). Each person is best with the tube that she had in the training, so this table does not measure the length of af_heart alone. The estimate from the formants (36.7) agrees with 36.

## 7. The training (M)
One run, 41 minutes in total (19:06 to 19:51 UTC with the breaks), 3,250 steps, one seed; 489 sentences (24.3 minutes of speech; 3 more had no plan of the mouth); another agent used the machine too. No text of a test in it (65 texts: nothing in common, not even five words in a row). No step with a value that is not finite. `data/train.json`.

| 20 dev sentences, Python engine | clb, 39 sections (as `picture`) | slt, 36 sections (start) | after 750 steps | end | forecast | limit |
|---|---|---|---|---|---|---|
| distance to her own sound, dB | 2.78 | 2.47 | N | **1.59 +-0.05** | 1.6 | 1.9 kept |
| training loss on them | | 3.41 | 2.77 | 2.675 | | |

So 0.3 dB came from the better tube and start, 0.9 dB from the training. In the last 1,250 steps the loss fell by 0.02 only: more time on the same speech gives little.

## 8. Results
### Distance to her own sound, dB (M; 15 texts, engine of the page, her times; `data/chain.json`)

| | `picture` | `mouth` | `away` | forecast | limit |
|---|---|---|---|---|---|
| her own sound, pulses of the recording | 3.06 | **1.84** +-0.07 | N | 1.8 | 2.1 kept |
| her own sound, pulses by rule | 3.24 | 2.03 +-0.03 | N | 2.1 | 2.4 kept |
| **picture from text, pulses by rule = text to speech at her times** | 3.91 | **2.92** +-0.08 | 3.29 +-0.09 | 2.9 | 3.2 kept (`away` is not her body) |

### 30 texts (M; folds `soft`; harmonics to noise with `breath`)

| | `picture` | `mouth` | `away` | af_heart | limit for `mouth` |
|---|---|---|---|---|---|
| F1, F2, F3 against af_heart, % | 10.2 6.1 6.6 | **6.5 3.5 1.8** | 11.3 4.5 7.6 | | 9 6 4 kept |
| F2 against the mean of slt and clb, % | 7.7 | 8.9 | 8.6 | 9.1 | 9.1 kept |
| mean distance of the back vowels, Bark | 1.8 | 2.4 | 2.2 | 2.85 | |
| S / SH against the vowels, dB | -10.1 / -6.0 | **-12.6 / -5.2** | -12.7 / -3.0 | -12.9 / -6.0 | within 3 dB: kept, `away` too (3.0 in SH). With more sounds SH is missed: section 13 |
| Z, dB | -12.1 | -15.7 | -15.9 | -13.0 | none (2.7 too weak) |
| colour, 14 bands, against af_heart, dB | 1.07 | **0.61** | 1.11 | | 1.1 kept |
| wrong words of 430, small.en / Parakeet | 17 / 15 | 19 / 14 | 21 / 14 | N | 21 / 19 kept |
| harmonics to noise, dB; change of the period, % | 17.3; 1.1 | 16.3; 1.3 | 16.5; 1.3 | 13.9; 2.2 | 16: **missed by 0.3** |
| median pitch, Hz; melody, semitones; times | 192; 1.84; 0.133 | 193; 1.82; 0.133 | 193; 1.81; 0.133 | 193 | as before |
| clicks; values not finite | 0; 0 | 0; 0 | 0; 0 | | kept |
| loudness before `gain`, LUFS; clips | -24.4; -23.5 | -23.1; -23.5 to -23.4 | -23.0; -23.5 to -23.4 | | kept |

Most wrong words are the same in the three forms and stand in the texts with numbers (a01 to a05); so a part of them can be the way the recogniser writes numbers (I). New in `mouth`: 2 in a10 for small.en.

### Likeness (M; ResNet34, TitaNet, ERes2Net; 30 texts, `soft`; `data/likeness.json`)

| | `picture` | `mouth` | `away` | af_heart |
|---|---|---|---|---|
| highest of the ten ARCTIC readers | 0.50 0.62 0.43 (clb) | 0.35 **0.45** 0.29 (ljm) | **0.24 0.30 0.14** | 0.29 0.49 0.26 |
| clb | 0.50 0.62 0.43 | 0.27 0.40 0.18 | 0.14 0.27 0.03 | 0.13 0.25 -0.01 |
| slt | 0.11 0.29 0.05 | 0.09 0.30 0.05 | 0.01 0.24 -0.03 | 0.25 0.35 0.26 |
| **af_heart** | 0.31 0.40 0.19 | **0.56 0.75 0.57** | 0.29 0.64 0.26 | |
| women less men | 0.24 0.19 0.20 | 0.12 0.14 0.05 | 0.06 0.08 0.02 | 0.14 0.10 0.05 |

With the folds of the page (`breath`) and a range (200 random choices of the texts; `data/range.json`), the highest of the ten:
`mouth` 0.36 (0.34 to 0.37), 0.44 (0.43 to 0.46), 0.27 (0.25 to 0.29). `away` 0.24 (0.23 to 0.25), **0.30 (0.29 to 0.32)**, 0.12 (0.10 to 0.14): never over 0.35 in 200 choices.

- **`mouth` misses the limit of 0.35** in TitaNet, and is on it in ResNet34. The nearest reader is ljm, to whom af_heart herself has 0.49 in TitaNet. The likeness to clb (0.40) is more than that of af_heart (0.25), although the start was slt and the condition of clb is not in it. A part of clb is thus in the common weights or in the engine (I). By the rule of section 3 this started the form `away`.
- **`mouth` is near to af_heart:** 0.56 0.75 0.57. Two different ARCTIC women have at most 0.53 0.52 0.45, so all three models can take her for af_heart. This is what a copy of a teacher does. The licence allows it (Apache 2.0); the page must say it, and the owner decides if he wants it.

## 9. `away`: another body (M on the 20 dev sentences, folds `breath`; `data/away.json`, 18 trials in two rounds)
A mix with other speakers did not help: less of clb (-0.2) gave 0.44 to clb, 0.2 of slt or s33 gave 0.46 and 0.47 to ljm. The body did:

| | highest of the ten, TitaNet | F1 F2 F3 against af_heart, % | colour, dB | SH, dB (af_heart -6.7) |
|---|---|---|---|---|
| `mouth` | 0.45 ljm | 7.9 4.6 2.0 | 0.9 | -4.4 |
| tube 35 sections | 0.39 | 7.8 6.8 4.3 | 1.0 | -3.9 |
| tube 34 sections | 0.31 | 7.8 9.7 8.7 | 2.0 | **+2.3** |
| tube 37 / 38 sections | 0.49 / 0.47 | N | N | N |
| **tube 35 sections and throat 0.9 (chosen)** | **0.32** | 8.3 4.5 6.6 | 1.3 | -4.0 |

34 sections make the too strong SH again that the check found in `body`; 35 do not. So `away` is a small change of size (length 0.73 of the present voice, throat 0.9) and keeps S, SH and the words. Price: 0.4 dB of distance to af_heart, F1 and F3 5 to 6 points worse, and she sounds a little smaller (I). It misses the limits for F1 and F3 against af_heart (but af_heart is not her goal) and "women less men" by 0.01 to 0.02 in two models.

## 10. What is lost now, and where
Text to speech at her times has 2.92 dB:

| part | before (`picture`) | now (`mouth`) |
|---|---|---|
| mouth, tube and folds | 3.06 | 1.84 |
| pulses by rule | 0.18 | 0.19 |
| picture network | 0.67 | **0.89** (a better mouth shows more of its errors, I) |

Inside the 1.84 dB (M, `scripts/parts.py`, `data/parts.json`; one part of our sound is replaced by hers. The parts are not independent, so they do not add up):
- her **irregular part of the voice** (breath, change from pulse to pulse) in place of ours: 0.65 dB stays, so **1.2 of 1.84 dB go away**. Our voice has 5 dB too little of it (100 Hz to 1 kHz).
- her sound without voice (hisses, bursts, pauses): 0.25 dB go away.
- her loudness (each 20 ms): 0.22 dB.
- by group of sounds (mean size of the error): vowels 3.4 dB, L R W Y 3.5, hisses 3.7, nasals 4.0, **P T K B D G 6.2**. The stops are 2 to 5 dB too weak over 600 Hz, with her own picture too.

**So the folds are now the largest part of the mouth-tube-folds loss, and the tube with the mouth is a small part.** Limit of this statement: a change by chance can never be equal to hers, so this 1.2 dB cannot be won as dB. The ear can still gain from it. It must be measured as an amount (harmonics to noise 16.3 against 13.9 dB; change of the period 1.3 against 2.2 %).

**What would give the next largest gain (I, sizes from the man's work, R):**

| | gain | cost |
|---|---|---|
| 1. the owner hears k1 and k5 as `picture`, `mouth`, `away` | decides the way | one minute |
| 2. **more speech of af_heart for the picture network:** 14 hours in place of 24 minutes. For am_michael: picture error 4.2 -> 3.4 dB, text to speech 2.2 -> 1.65 dB | **about 0.4 to 0.5 of 2.92 dB**; the largest gain in dB | 6 free runners for 31 minutes, then 35 minutes on one; about 4 runner hours; the owner's agreement |
| 3. folds: numbers for her in the rules (more breath, more change of the period; choose on the dev sentences against her amounts) | no dB; less regular voice | no training; about 1 hour |
| 4. releases of the stops 3 to 5 dB stronger | small in dB; T and K clearer | about 1 hour, a rule or a part of the loss |
| 5. longer training of the mouth with 66 minutes of speech (am_michael: 1.28 -> 1.00) | 0.2 to 0.3 dB | one free runner, 70 minutes |

## 11. What the page needs (nothing changed there)
1. `MOUTH=research/woman-mouth-20261229/nets/hear-heart.npz python3 research/woman-picture-20261229/scripts/make.py research/woman-mouth-20261229/scripts/forms.json <folder> mouth` (or `away`; `MOUTH` as a full path), then the two files `new-voice-<form>.json` and `.bin` in place of `data/new-voice-woman.json` and `.bin`.
2. `PEOPLE.woman` in `new-voice.js`: `mouth` = `{ rhythm: 'woman', pitch: 1.78, gain: -0.5 }`; `away` = `{ rhythm: 'woman', length: 0.972, throat: 0.9, pitch: 1.78, gain: -0.6 }`. No `back`, `colour`, `soft` or `larynx`. (`length` is against the 36 sections of her file.)
3. `tools/make-new-voice-data.py` must make these files, a new `?v=`, and the text of the page: the mouth, the picture and the melody learned from the synthetic voice af_heart (Kokoro-82M, Apache 2.0), and with `mouth` that she sounds near to af_heart.
4. Size: 1.79 MB, 1.50 MB with gzip, only when she is chosen (as `body`). Networks until the first sound in Node: 91 ms (`picture` 87, on this busy machine). The engine needs the branch `wip/geckospeach-woman2` (persons with own networks); this work changed no file of the engine.
Not tested: the page with these files.

**Which form?** By the limits: `away`, because it is no real reader and the words stay. By nearness to a (synthetic) person who speaks well: `mouth`. The ear decides.

## 12. Not tested
A person's ear; Safari; an iPhone; the page with the new files; readers other than the ten; the ten old persons with the new common weights; other seeds (one run only). The 30 texts were used in the work before too, but they chose nothing here. No independent check yet.

## 13. Independent check (2026-12-29, after the results; numbers and tools: section 12 of `../woman-repair-20261229/README.md` on branch `wip/geckospeach-woman3`)
Kept (M): no test text in the training; limits not changed; network, data files and all 27 clips made again, equal byte for byte; 1.84, 2.92 and 3.29 dB equal; engine unchanged for the other persons; 0 clicks.
Corrections (M, 40 new texts, or 100 texts for the sounds):
- **SH is not kept.** Section 8 had 15 SH and no CH. With 55 SH and 45 CH, each against the same sound of af_heart: `mouth` SH +3.7, CH +3.1 dB; `away` +5.1, +4.9 dB. The limit was 3 dB.
- **S is dull over 7.5 kHz** in all forms: at 7.5 to 9.5 kHz `mouth` is 8 dB, at 9.5 to 11.8 kHz 21 dB weaker than af_heart. The measure of section 8 ends at 7.5 kHz.
- **`away` is not a little smaller but as small as `body`:** F1 to F3 9.3 % high (`body` 9.8, `mouth` 5.0, af_heart 4.2 %).
- **`away` is not a clearly different person from af_heart:** TitaNet 0.65; two different real women have up to 0.52.
- Likeness to the ten readers as in section 8: `mouth` 0.35 0.46 0.26 (ljm; missed), `away` 0.23 0.33 0.11 (clb; TitaNet 0.32 to 0.34; kept).
- "Too regular" is true against af_heart only. The real reader clb is about as regular.
- Better than the record says: UTMOS22 `mouth` 4.26, `away` 4.23 (af_heart 4.48, `body` 3.23). No ear.
Next (trial on the dev sentences): `hiss: { SH: [-4, -4], CH: [-3.5, -3.5] }` of the other branch brings SH and CH of `mouth` to +0.6 and -0.8 dB, without training.
Repaired here: `make.py` and `clips.py` are now equal on both branches (the data stay equal byte for byte); the lessons in the skill.
