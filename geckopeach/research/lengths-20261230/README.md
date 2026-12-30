# Are the lengths of our sounds like those of real readers? (started 30 December 2026, 06:21 UTC)

Branch `wip/geckospeach-beat`, from `wip/geckospeach-join` (effe53c82). M measured, R read, I inferred, N not tested. **No person has judged anything here. Computer scores do not prove a good voice.** No sound of a reader or of Kokoro is in the repository.

**In short (details: sections 6, 7, 13).**
- A precise tool exists now: it sees differences of 4 to 10 % in a group of sounds, but not in one single sound.
- The old suspicions were mostly errors of PocketSphinx. The man's strong vowels are only a little too long, and the woman is a little quick, not 13 %.
- Proved, in both persons and in Kokoro, their teacher: vowels of small words are too short. **Corrected by the independent check (section 19):** "each word has nearly the same length in each sentence" is wrong; the man's strong vowels ARE too long against his weak ones (0.13 ln with borders set by hand); second stress is 0.12 to 0.14 too long in both, not 0.27.
- Repair: a network of 107 kB that learned the lengths from 245 real readers. Options `lengths` and `chance` of a person, off by default. **With borders set by hand the likeness to 16 readers grows from r 0.54 to 0.61: the gain is real.** About half or more of the fault in small words is gone. The chance of a word (0.10) made it worse and is now off.
- Clips: section 19. Nobody has listened to them.

**Sections 1 to 5 were written and pushed before any number of this work.** I had read `../real-rhythm-20261230/README.md` (sections 1 to 21), `../real-readers-20261229/README.md` and `../join-20261230/README.md`. So I knew these suspicions: the man has too long strong vowels and too short weak vowels (0.75 ln against 0.47 to 0.55), and the woman speaks about 13 % quicker than the middle reader.

## 1. The tool
The English acoustic model of the Montreal Forced Aligner (`english_us_arpa` 3.0.0: Gaussian mixtures for three sounds in a row, learned from 2,485 speakers; it uses the same names of the sounds as we do). I use the programs of Kaldi (conda-forge, 5.5.1172) direct and not the package of the aligner, because that needs 2 GB. The steps are the same: first pass for all speakers, then one adaptation for each speaker (fMLLR), then the second pass. One change: the aligner looks each 10 ms. I give it the same sound a second time 5 ms later, so it looks each 5 ms.
The program gets **our** sounds of each text. A pause between two words is free. It gets no information about our times.

## 2. Test of the tool, before it measures a reader
Our own voice has times that we know. The program `scripts/wrong.mjs` changes the lengths before the sound is made, by a known factor. 40 sentences, woman8 and man8.
| | test | what it must show |
|---|---|---|
| A | true lengths against measured lengths of each sound | the error of one sound (SD of ln), and the constant error of each group |
| B | strong vowels, weak vowels, consonants before the vowel, consonants after it, last syllables: each group alone x 1.05, 1.10, 1.20, 1.35 | the measured change of the group. **Limit: at 1.10 and 1.20 the measured change is 0.7 to 1.3 times the true one, for all five groups** |
| C | each sound wrong by chance, SD of ln 0.05, 0.10, 0.20, 0.35; all sounds the same length; eSpeak NG | r with the reader of the same sentence goes down. Limit: chance of 0.20 is seen (lower than the true form by more than 2 standard errors of the difference in pairs) |
| D | PocketSphinx on the same sounds | the old tool, to compare |
| E | the constant error of a group must not depend on the voice: woman, man, lower man, Kokoro (own times, +-15 ms) | the largest difference between two voices is the smallest difference from a reader that I may call proved |

**Smallest error that can be seen:** for a group: the largest of (2 standard errors, the difference of row E). For one sound: 2 SD of row A.
**Stop:** if no group sees 15 %, the work stops with this result.

Forecasts (I): SD of one sound 0.20 to 0.25 ln (PocketSphinx 0.32 to 0.36), so one sound: 40 to 50 %. Groups: 5 to 8 % for vowels, 10 to 15 % for consonants. Equal lengths: r under 0.3. eSpeak NG: r 0.45 to 0.55.

## 3. The comparison
**Readers:** LibriTTS (CC BY 4.0) dev.clean: 40 readers. Our voices and Kokoro say the same sentences, so each place has the same sound and the same words. Sentences of 5 to 30 words, at most 10 for each reader (Kokoro fewer, if it costs too much time).
**A sound counts in relation to the speed of its sentence:** ln(length) less the mean of the sentence, without the last syllable before a pause. So speed and rhythm are two different measures.
**Measures**, for each reader a mean over the places, then 5 %, middle, 95 % over the readers; ours against the readers of the same sex:
1. strong less weak vowels (weak: no stress in the dictionary); strong, second-stress and weak vowels each.
2. consonants before the vowel, consonants after it, groups of two or more consonants, single consonants.
3. last syllable of a sentence and before a pause inside it: vowel, consonants after it.
4. small words (the, of, he) less others.
5. the speed inside a sentence: strong words with a pause after them or at the end of a phrase, first and last third, nouns and verbs; and how much the speed of neighbouring words changes (SD of the word speed that the network of the mean reader does not explain).
6. speed of the whole: sounds for 1 s without pauses.
7. each kind of sound (39), against the readers.
8. SD of ln(length) in one sentence, and r with the reader of the same sentence.

**A fault is proved** if ours is outside the 5 to 95 % range of the readers of that sex and the difference from the middle reader is larger than the smallest error of section 2. **Probable:** outside the middle half and larger than that error.

Forecasts (I): man strong less weak vowels: proved, 0.1 to 0.2 over the middle. Woman speed: probable, 8 to 13 % quick. Kokoro has the same faults, because it was the teacher. Last syllable: inside. Neighbouring words: our speed changes too little.

## 4. The repair
First simple factors for the groups that are proved. If the measures of section 3 then still show faults, or r with the reader does not go up, a small network: the network of today learns on from readers of train.clean.100 (other readers), at most 60 minutes. The lengths of the readers come from the aligner, ours come from the network, so the constant error of the aligner on our own voice is taken away first, for each kind of sound. The speed of a reader is an input (class Style) and not learned as a habit.
Choice: dev.clean only. Then freeze, push, one test on **readers that no step of this project used** (LibriTTS train.clean.360, about 20 women and 20 men), other sentences.

| | measure in the test | limit for the new lengths |
|---|---|---|
| 1 | strong less weak vowels | inside 25 to 75 % of the readers, or half of the old distance |
| 2 | number of proved faults (section 3, measures 1 to 6) | fewer than now, none new |
| 3 | r with the reader of the same sentence | not under now; forecast +0.02 to +0.04 |
| 4 | speed of the whole | inside 25 to 75 % |
| 5 | wrong words, clear, small.en and Parakeet, all test sentences | not over now by more than 1 % of the words |
| 6 | wrong words in noise (speech noise, 0 dB) | not over now by more than 2 % |
| 7 | UTMOS22 | not under now by more than 0.1 |
| 8 | longest and shortest sounds | none over the 99.9 % or under the 0.1 % value of the readers, more often than now |
| 9 | clicks (largest step between samples against the loudness near it), not finite values, largest sample | not more than now |
| 10 | persons without the option | the same samples, sha256 |

If 3, 5, 6, 8 or 9 fails, the new form is not for the page before the owner has listened. A limit that is missed stays in the record.

## 5. Different chances for man and woman, and the similar melody
Both persons get their chance from the text only, so they say the same text with the same choices. The repair adds the name of the reading to the chance. Test: r between the chance values of woman and man over 100 texts, now 1, then near 0. The melody of one sentence against the next (man 0.40; readers up to 0.36): if one number of class Style brings the man to 0.30 to 0.36 on dev.clean and the likeness to the reader falls by less than 0.02, I take it.

## 6. What was built for the test of the tool (30 December, 06:50 to 07:35 UTC)
**Changes of the plan, made after the first numbers of the tool on our own voice, before any reader was compared:**
- 20 sentences of 8 to 14 words, not 40 (time): `data/proof-aligner-first.txt`.
- **The Montreal model alone missed my limit** (section 2, B): it sees a change of 5 % in each group, but it shows only a part of it: strong vowels 0.8, consonants before the vowel 0.7, after it 0.63, **weak vowels 0.45 to 0.5**. It makes weak vowels 0.27 (ln) too long. One sound: SD 0.35 to 0.37. The settings of its search do not help.
- **So I added a second tool** (`scripts/frames.py`): a small network says for each 5 ms which sound it is. It learned the borders from 153 sentences of our five persons, whose times are known and were made wrong by chance (SD 0.4), so it cannot learn a usual length; and from 577 sentences of 26 readers with the borders of the Montreal model, then with its own (22 minutes in all). It may move a border by at most 40 ms. The result is the mean of both tools (0.6 of the network). Their errors are different, so the mean is better than each one.
- **Kokoro is the judge of this tool**, because the network never heard Kokoro and Kokoro has known times (+-15 ms).

| | Montreal model | with the network |
|---|---|---|
| border, middle error: our voice / Kokoro woman / man | 9.8 / 10.0 / 9.4 ms | **5.9 / 7.5 / 7.1 ms** |
| one length, SD of ln: the same three | 0.37 / 0.41 / 0.38 | **0.28 / 0.33 / 0.33** |
| the same on 368 other sentences of our voices | 0.35 | **0.245**, and 0.22 without the constant error |
| constant error of weak vowels: the same three | +0.26 / +0.27 / +0.21 | +0.09 / +0.11 / +0.06 |

- **Real voices.** Praat made one group of sounds in the recordings of 35 readers 1.2 or 0.83 times as long (`scripts/stretch.py`). The Montreal model shows 0.87 and 0.94 of the change for strong vowels, 0.74 and 0.63 for weak ones, 0.70 to 0.75 for consonants. So it works on real voices too, a little better than on ours.

### The smallest error that this tool can see (M; `data/proof-both.txt`)
Our voice with known errors, 20 sentences; five voices with known times (three of ours, two of Kokoro).

| group | share of a true change that it shows | constant error, lowest and highest of the five voices | **smallest difference that I call proved** (range of the constant error / share) |
|---|---|---|---|
| strong vowels | 0.72 to 0.90 | -0.06 to -0.01 | **6 %** |
| weak vowels | 0.43 to 0.59 | +0.07 to +0.12 | **10 %** |
| consonants before the vowel | 0.68 to 0.74 | -0.02 to +0.02 | **6 %** |
| consonants after the vowel | 0.43 to 0.73 | -0.06 to -0.04 | **4 %** |
| last syllable | 0.88 to 1.01 | -0.04 to +0.01 | **5 %** |
| one single sound | | SD 0.25 (ours), 0.33 (Kokoro) | **65 to 95 %** (2 SD) |

- True errors of 5, 10, 20 and 35 % of a group are all seen: the measured change is 3 standard errors or more in all 40 cases.
- **My limit B is missed for weak vowels** (0.43 to 0.59; limit 0.7) and in part for consonants after the vowel. I do not know the cause. One explanation (I): our mouth moves so slowly that a weak vowel with a longer time does not sound longer by the same amount.
- r with one reader is a blunt measure: it falls by 0.05 to 0.06 for chance errors of 35 %, but by only 0.015 +- 0.008 for 20 %. So limit C is just missed in one voice and just kept in the other. All sounds of one length: 0.39 and 0.37 (0.70 and 0.71 with our lengths), eSpeak NG 0.46.
- **So:** the tool is good for groups from 4 to 10 % on, not for single sounds. The work goes on.

## 7. Our lengths against 38 readers of dev.clean (M, choice data; `data/compare-dev.txt`)
21 women with 212 sentences, 17 men with 171; ours and Kokoro say the same sentences. ln against the mean of the sentence. Readers: 5 %, middle, 95 %. "Pair": ours less the reader of the same sentence, middle over the readers, and the share of the readers on this side.

| | woman8 (readers) | pair | man8 (readers) | pair | Kokoro has it | |
|---|---|---|---|---|---|---|
| strong less weak vowels | 0.64 (0.30 0.59 0.76) | +0.02 | 0.69 (0.21 0.59 0.87) | +0.08, 76 % | man yes, more | **the suspicion against the man is small: probable, not proved.** PocketSphinx made it larger |
| speed, sounds for 1 s | 13.4 (11.2 13.0 14.3) | +0.7 | 11.9 (10.6 12.2 14.1) | -0.8 | yes | **the woman is 3 to 5 % quick, not 13 %**; inside the readers |
| **vowels of small words** (the, of, he) | **-0.34** (-0.32 -0.16 -0.01) | **-0.17, 100 %** | -0.37 (-0.37 -0.24 -0.07) | **-0.15, 100 %** | half | **proved: too short** |
| **vowels with second stress** | 0.07 (-0.35 0.06 0.17) | +0.08, 83 % | 0.19 (-0.17 -0.03 0.28) | **+0.27, 100 %** | yes, more | **man proved: too long** (the BO of "everybody", the A of "afternoon") |
| **groups of consonants before the vowel** | **0.14** (-0.15 0.04 0.13) | **+0.10, 95 %** | 0.17 (0.02 0.13 0.25) | +0.04 | yes | woman proved: too long |
| one consonant before the vowel | 0.31 (0.14 0.22 0.35) | +0.09, 100 % | 0.31 (0.20 0.25 0.35) | +0.04 | yes | probable |
| last vowel of a sentence | 0.64 (0.23 0.71 0.87) | +0.02 | 0.63 (0.22 0.52 0.72) | +0.15, 82 % | man yes | probable in the man |
| last consonants of a sentence | 0.65 (0.35 0.67 0.96) | +0.03 | 0.47 (0.35 0.56 0.83) | -0.16, 82 % | no | probable in the man: too short |
| **the length of a whole word against what the text says: SD, content words** | **0.11** (0.15 0.18 0.22) | -0.08, 100 % | **0.07** (0.15 0.19 0.25) | -0.12, 100 % | yes (0.12, 0.11) | **proved, the largest difference** |
| **SD of the consonants in a sentence** | 0.45 (0.43 0.54 0.59) | -0.09, 90 % | **0.42** (0.48 0.54 0.59) | **-0.12, 100 %** | half | man proved: his consonants are too equal |
| last third less first third of a sentence | -0.06 (-0.18 -0.02 0.05) | -0.02 | -0.02 (-0.15 -0.05 0.09) | +0.03 | | inside |
| r with the reader of the same sentence | 0.726 | | 0.696 | | 0.729, 0.702 | |

**Corrected in section 19:** the row "length of a whole word against what the text says" uses our own network as the reference, so it cannot prove this. By the rule of section 3 the vowels of small words and the second stress of the man are "probable", not "proved" (both are inside 5 to 95 %).

**In words (not correct, see section 19):** a person does not say each word in its usual time. Some words are 15 % longer, some 15 % shorter, and small words are not so short. Our voices, and Kokoro, give each word nearly the same time in each sentence. This is the largest difference in the lengths. Whether a listener hears it is not tested.
Single sounds of the man (100 or more examples together): TH +0.30, HH +0.30, W, AA +0.16, Z -0.24, AH -0.17. The woman: AH, IH -0.16, B, P, F +0.12 to +0.15.
Forecasts: man strong less weak: wrong (smaller). Woman's speed: wrong (smaller). Kokoro has the same faults: mostly right. Last syllable inside: right for the woman. Neighbouring words change too little: right.

## 8. First clips (30 December, 07:55 UTC): not final, replaced by section 12
**Use commit eb75799cffb5919855619855a863452224ac0b9d.** (Two commits before it are wrong: 914284b1a holds no clips, because a sparse checkout rule kept them out. 46c5fe6be holds the men in an older form: the lower man was made for a shorter throat than on the live page. The clips of the woman did not change.) `clips-first/<text>-<person>-<now or lengths>.mp3`; persons `woman8`, `man8`, `lower8`; texts k1 to k6, t1, t6 (short), p1, p2 (paragraphs); -23 LUFS, mp3 128 kbit/s. Only the lengths of the sounds are different. The melody numbers and the pauses are the same; the pitch of a syllable can change a little, because it sees the new length.
The network learned for 1 minute from 26 readers (683 sentences). **Nobody has listened. No test is done.**
What I expect a listener to notice (I): the man is less hammering, small words are less swallowed, single words are a little longer or shorter than now.

On the plan, against the readers of dev.clean (M): r with the reader of the same sentence woman 0.716 to **0.739**, man 0.700 to **0.721**; man strong less weak vowels +0.09 over the reader, now 0.00; vowels of small words -0.19 and -0.14 under the reader, now -0.09 and -0.06.

## 9. Different chances, and the similar melody (M)
**Chances:** r of the chance values of woman and man over 100 texts (525 values): **1.000 now, -0.07 with the option `chance`** (a name for each person; without it all samples stay the same). So the two persons no longer say the same text with the same choices. `scripts/chance.mjs`.

**The melody of one sentence against the next one** (`scripts/tune.py`, dev.clean, pitch of each vowel; readers in the sound, ours in the plan):

| | man: like the next sentence | like the reader of the same sentence | strong less other syllables, semitones |
|---|---|---|---|
| readers, 5 / 50 / 75 / 95 % | 0.02 / 0.19 / 0.26 / **0.37** | | -0.1 / 1.5 / 1.95 / 2.4 |
| man8 now | **0.42** | 0.509 +- 0.02 | 1.1 |
| more chance on strong words (0.4 to 0.7) | 0.38 | 0.477 | 1.1 |
| the same, 1.0 | 0.34 | 0.439 | 1.1 |
| more pitch on strong syllables (-0.1 to 0.2) | 0.40 | 0.518 | 2.0 |
| the same, 0.4 / 0.7 | 0.38 / 0.34 | 0.518 / 0.511 | 2.6 / 3.5 (outside) |
| both, 0.55 and 0.2 | 0.38 | 0.505 | 2.0 |

**One number is not enough, so I did not repair it.** To get under 0.37, the man loses 0.05 or more of his likeness to the readers, or his strong syllables go higher than in 95 % of the readers. The woman has 0.45; readers of her sex go up to 0.58, so she is inside. The cause is probably that the melody network gives the same usual line to each sentence (I). That needs a new network, not a number.

## 10. The length network (choice data dev.clean; 08:20 UTC)
- **Learned from** LibriTTS train.clean.100: 18 parts, up to 26 sentences of 5 to 32 words of each reader; only numbers are kept. The constant error of the tool on our own voices is taken away first (`scripts/bias.py`). Start: the length network of the woman. New inputs: the speed of the sentence and the sex. `scripts/train.py`.
- **First network of 10 minutes** (13 parts, 176 readers, 4,614 sentences). SD of the error of one length against the readers of dev.clean: 0.46 now, **0.37 women, 0.39 men** (the tool alone has 0.22 to 0.25).
- Plan against readers of dev.clean, r with the reader of the same sentence: woman **0.716 to 0.801**, man **0.700 to 0.776**. All proved faults in groups of sounds are gone in the plan: vowels of small words -0.19 to 0.00 and -0.14 to 0.00; second stress +0.16 to 0.00 and +0.24 to +0.02; groups before the vowel +0.11 to +0.05; last vowel of the man +0.18 to +0.02.
- **Words by chance.** The network explains most of a word. What it does not explain: SD 0.14 to 0.16 for content words in the middle reader (`scripts/words.py`; the error of the tool, 0.05, is taken away). A longer word is not higher (r 0.03 to 0.06), and it says nothing about the next word (r -0.06). So the new lengths get a chance for each word. It costs likeness, because our chance does not know the text: SD 0.10 gives r 0.791 and 0.766. I take **0.10**, less than the readers have. A larger value could put weight on a wrong word.
- **Speed.** The network says 12.8 (woman) and 12.6 sounds/s (man), middle readers 13.0 and 12.2. The man gets 4 % slower.

## 11. Frozen (08:30 UTC), before the test
- **Chosen network:** 245 readers of train.clean.100 (126 women), 6,362 sentences, 324,741 sounds, 10 minutes. All length networks together learned for 22 minutes; the network of the tool learned for 22 minutes. SD of one error on dev.clean 0.3685 (women), 0.386 (men). 107 kB, and 22 kB of numbers: `new-voice-lengths.bin`, `.json`.
- **Numbers** (`scripts/numbers.json`): chance of a word 0.10 for both; the man 0.036 slower than the middle man says. A mistake: in the first clips the man was made 5 % *quicker*, not slower (wrong sign). So he speaks too quickly there.
- Plan on dev.clean (`data/plan-dev-chosen.txt`): r with the reader woman 0.716 to **0.794**, man 0.700 to **0.769**; speed 12.7 and 12.4 sounds/s (readers 13.0 and 12.2).
- **Engine:** option `lengths` ('woman' or 'man') and option `chance` (a name), both off by default.

```
577cd7752a21b6759a36366930bccf0834524e3c8d11e113ab0aecc886cf42bb  new-voice-lengths.bin
b37d361656067cb01b34771f82d12c45636baad1221210f536aee1112a63d846  new-voice-lengths.json
6efadfb33983abdbfd5f74f2a36ae062b4051995be47d36f01d95dc2c26c766f  scripts/numbers.json
6ba65fc0d05477dd1f773a9e69993fb5f06e9bd6eecf734fedfd99ca0ff8356c  scripts/forms.json
034a5de38a08f9b6be4b35191a7da0c2b4bf1c14b13e9d413cbb0cb1eb2c0a69  geckopeach/new-voice.js
```

**The test, one time.** LibriTTS train.clean.360, parts 3, 20, 37, 54, 66: no reader is in the parts of sections 3 and 10 (checked by number). `scripts/pick.py` took 20 women and 20 men by chance, 5 sentences of 6 to 18 words each (200 sentences). The numbers of these readers were collected while the network still learned; I compared nothing with them before this freeze. Our woman8 and woman9 say the sentences of the women, man8 and man9 those of the men; the lower man says 40 of them. All in the **sound**, measured with the tool of section 6, the constant error taken away for all.
Limits: the table in section 4. Rows 5 and 6 with small.en and Parakeet on 100 sentences of each sex, clear and in speech noise at 0 dB; row 7 with 40 sentences for each form; row 8 with the 0.1 % and 99.9 % values of the readers of the test.
Forecasts (I): 1 kept for both. 2: 4 to 6 faults now, 1 or 2 new; the spread of the whole words and of the consonants stays too small. 3: +0.04 to +0.07. 4 kept. 5 and 6 kept, a little better in noise, because there are fewer very short vowels. 7 not changed by more than 0.05. 8: a few more long sounds. 9 and 10 kept.

## 12. Final clips (08:41 UTC): replaced by section 19
Commit **9208a04b6046bd7c9b061f3665f34002f04b2516**, `clips/<text>-<person>.mp3`. Texts k1 to k6, t1, t6, and the paragraphs p1, p2. -23 LUFS, mp3 128 kbit/s. All from the frozen code and numbers.
- **now:** `woman8`, `man8`, `lower8` (the persons of https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/people-live-8/ , here with the two later repairs of `../real-rhythm-20261230`, the end of questions and the pauses in lists).
- **lengths:** `woman9`, `man9`, `lower9`: lengths from real readers, and other chances for woman and man. So the melody is different too. In the first clips it was the same.
- They replace the first clips (section 8), in which the man speaks too quickly. The first clips are only in the history now.

**The live page:** `node ../join-20261230/page.mjs <folder of people-live-7> <new folder>` makes ten persons: 9 with the new lengths, 8 with the lengths of people-live-8. Tested in Chromium at phone size (M): all ten speak with all four choices of the folds, first sound after 61 to 76 ms, Stop works, no errors.

## 13. Result of the test (M; one time; 20 women and 20 men of train.clean.360, 5 sentences each)
In the **sound**, tables in `data/test-compare.txt`, `data/test-extremes-clicks.txt`, `data/test-utmos22.json`, `data/same.txt`. "Now" is woman8 and man8, "new" is woman9 and man9.

| | measure | woman now, **new** (readers 5, 25, 50, 75, 95 %) | man now, **new** (readers) | limit kept? |
|---|---|---|---|---|
| 1 | strong less weak vowels, ln | 0.56, **0.60** (0.30 0.44 0.62 0.74 0.96) | 0.74, **0.69** (0.40 0.57 0.66 0.81 0.93) | yes, yes. But "now" was inside too |
| 2 | measures outside the 5 to 95 % range | 4, **2** | 5, **3** | yes, none new |
| 3 | r with the reader of the same sentence | 0.708, **0.729**: +0.021 +- 0.007 | 0.713, **0.735**: +0.022 +- 0.007 | yes; at the low end of section 4, **under the forecast of section 11** |
| | the same, our lengths from the plan | 0.672, **0.755**: +0.083 +- 0.007 | 0.698, **0.763**: +0.065 +- 0.008 | (not a limit) |
| 4 | sounds for 1 s | 13.2, **12.6** (9.3 11.1 11.9 12.4 14.0) | 11.9, **12.4** (11.2 11.7 12.4 13.0 14.3) | **woman no, just** (12.4); man yes |
| 7 | UTMOS22, 40 clips | 4.01, **4.05** +- 0.04 | 3.85, **3.91** +- 0.03 | yes |
| 8 | longer than 99.9 % of the readers / shorter than 0.1 %, of 1,000 sounds | 0 and 1.0, **0 and 0.7** | 0 and 0, **0 and 0.2** | woman yes; **man no: one sound of 4,159** |
| 9 | clicks, not finite values | 0, **0** | 0, **0** | clicks and finite values yes. **Largest step between two samples: no.** It is 0.74 and 0.88 of the largest sample (before 0.56 and 0.73). These are the releases of one D (woman) and of two T (man), not vowels. In the middle file and at 90 % the step is the same (0.26 and 0.27; 0.39; man 0.26 and 0.25; 0.58 and 0.55) |
| 10 | persons without the options, 116 sounds | the same, sample for sample | | yes |

**What got better in the sound:**
- vowels of small words against the reader of the same sentence: woman -0.09 to **-0.02**, man -0.08 to **0.00**.
- length of a whole word against what the text says, SD of content words: woman 0.10 to **0.14** (readers 0.13 to 0.26), man 0.06 to **0.14** (0.12 to 0.25). Still less than the middle reader (0.17 and 0.19).
- last consonants of the man -0.18 to -0.08; one consonant before the vowel, woman +0.08 to +0.05.

**What did not get better:** the spread of the consonants in a sentence stays too small (0.43 and 0.43; readers 0.44 to 0.63 and 0.48 to 0.62). A network that learns a mean gives means. The spread of all sounds is also too small.

**Not measured:** second stress (only one reader has 5 such vowels in the test). This repair rests on dev.clean only.

**Two readings of row 3.** In the plan the gain is large, in the sound it is small. The tool shows only a part of a change (section 6), so the sound hides a part of the gain. But the network learned from numbers of the same tool, so it may also have learned a habit of the tool, and that part of the gain in the plan is not real. The truth is between 0.02 and 0.08. I cannot say where.

**Similar melody with the new form** (plan, dev.clean): man 0.42 to 0.40, woman 0.45 to 0.44. I also gave the man four other names for his chance: 0.38 to 0.41 with the old lengths, 0.38 to 0.43 with the new ones; the likeness to the readers is 0.48 to 0.51 in both. So the new lengths do not change the melody, and one name for the chance is worth +-0.015.

**Does a reader slow down at important words?** Yes, some words are longer than the text says (SD 0.14 to 0.16 for content words), but these words are not higher (r 0.03 to 0.06) and the next word does not change with them (r -0.06). I cannot say from the text which words they are. So our chance puts them at random places: this is the largest risk for the ear.

Forecasts: 1 right. 2 right for the number of faults, right for the spread. 3 wrong (too high) in the sound, right in the plan. 4 wrong for the woman. 7 right for the woman, just wrong for the man (+0.06). 8 wrong: no long sounds.

### Words (rows 5 and 6; M; `scripts/wrong-words.py`, `data/test-words-*.json`)
Wrong words, %. In brackets: change, and the range of 95 % (sentences drawn again by chance). small.en got only 50 sentences of each sex, not 100, because the machine was too slow: a change of the plan, made before I saw any number of small.en.

| | woman8, **woman9** | man8, **man9** | limit |
|---|---|---|---|
| clear, Parakeet, 100 sentences | 2.7, **2.8** (+0.2; -0.4 to +0.8) | 2.4, **3.3** (+0.9; +0.1 to +1.8) | +1: kept, the man just |
| clear, small.en, 50 | 5.2, **4.4** (-0.9; -2.3 to +0.3) | 6.0, **5.7** (-0.4; -2.3 to +1.4) | kept |
| speech noise 0 dB, Parakeet, 100 | 11.9, **10.2** (-1.6; -4.1 to +0.7) | 14.4, **13.2** (-1.2; -3.9 to +1.5) | +2: kept |
| speech noise 0 dB, small.en, 50 | 17.6, **19.9** (+2.3; -1.8 to +6.1) | 22.6, **22.0** (-0.5; -5.8 to +4.3) | **woman missed** (+2.3); the range is wide, and Parakeet says the opposite |

The new errors of the man in the clear: about half are only other spellings ("there four", "1830", "two" for "too", "Rachel"). Real ones: "deity" for "gaiety", "death" for "deft", "tape" for "cape", "drive" for "doctor".

## 14. What this means for the page (for the repaired form see section 19)
By my rule of section 4 (rows 3, 5, 6, 8, 9), **the new form must not go on a page as the normal voice before the owner has listened to the clips.** Three limits are missed, all by a little: words in noise for the woman with one of two judges, one very short sound of the man, and the largest step at three releases. The page of section 12 is ready and shows both forms side by side. It gives the choice to the owner and does not replace a voice.

## 15. Open
- Nobody has listened. The question for the owner: does the voice with the new lengths sound more natural, or do single words get a wrong weight?
- No independent check. The first thing to check: does the network copy a habit of the tool (section 13, two readings)? Lengths that people marked by hand would decide it.
- The spread of the consonants is still too small, the melody of the man still repeats, and the weight of a word does not follow the meaning.
- Only woman8 and man8 were tested with all measures. The lower man has clips; `folds9` and `higher9` only spoke in the page check. All four men use the same lengths.
- The Kokoro test of the aligner has 20 sentences of each voice; its times are known to +-15 ms.
- Data: LibriTTS (H. Zen and others, 2019, CC BY 4.0, from LibriVox). The acoustic model of the Montreal Forced Aligner was used as a tool only and is not in the repository.

## 16. The checked men (09:20 UTC, after the test)
While I tested, the join branch got the men of the independent check (`source` without the narrow tone at 3.8 kHz). I merged it. So on the page of section 12, `man8`, `man9`, `folds8` and `folds9` have the newer sound; the clips and the test have the sound of people-live-8. This changes the colour of the sound, not the lengths: the lengths do not see `source`. Words and UTMOS22 of `man9` with the newer sound are not tested. The page check ran again after the merge: all ten persons passed.

## 17. Independent check: plan (30 December, 09:30 UTC, written and pushed before its numbers)
By another worker than sections 1 to 16. I had read the record, the scripts and the tables, and no more. Three doubts from this reading (R):
- **The measure "speed of a word against the usual one" (section 7, the "largest difference") compares each voice with our own length network of today** (`res` in `compare.py` is the length less `usual`, and `usual` is the network that makes the man). So woman8 and man8 have a small value because they are made by this network (or by its sister), not because of what a reader does. For a reader the value also holds each error of our network. The measure cannot show that "each word has nearly the same length in each sentence".
- **Section 3 says "proved" only if ours is outside the 5 to 95 % range.** The table says for man8: vowels of small words -0.366 (range from -0.374), second stress 0.185 (range to 0.279). Both are inside. By the rule written before the numbers they are "probable", not "proved".
- The tool, its network and the numbers of the readers are deleted and not in the repository. So nobody can repeat the comparison as it was made.

**Another judge, without any aligner:** the open sample of TIMIT (16 American readers, 8 women, 8 men, 10 sentences each; the borders of the sounds and words were set and checked **by people**; CC BY-NC-SA, used only on this machine, only summary numbers go into the record). Our lengths come from the plan. So no tool is in the comparison, and the network cannot win by a habit of the tool.

| | question | measure | limit |
|---|---|---|---|
| K1 | is the gain of the new lengths real? | r of ln(length) with the reader of the same sentence, as in section 13, new less now; mean and standard error over the 16 readers | real if over 2 standard errors. Like the plan (+0.065 to +0.083) = no habit of the tool; +0.02 or less = mostly habit |
| K2 | are the faults of section 7 there with borders by hand? | vowels of small words, second stress, strong less weak, spread of the consonants, speed: ours less the reader | same sign, and more than 2 standard errors |
| K3 | do we change words too little? Without our network as the reference | sa1 and sa2, which all 16 say: SD of a word against the mean of the **other** readers, for a reader, for now, for new, for new without the chance of a word; and SD of one and the same small word in different sentences of one voice | new is nearer to a reader than now |
| K4 | what does the chance of a word cost or give? | K1 with chance 0 and 0.10 | |
| K5 | the counts "outside the readers: 4 to 2, 5 to 3" without the measures that use our network as the reference | from `data/test-compare.txt` | |
| K6 | can the work be repeated? | clips of commit 9208a04b6 again from its code; old persons on the join branch and here; page and page check; words from the saved texts | the same samples, or a reason |

Forecasts (I): K1 +0.03 to +0.05. K2 small words yes, second stress yes but with few examples. K3 a reader has 0.12 to 0.16 against the others, now 0.12 (because our network is wrong in some words), new 0.10 without and 0.14 with the chance. K4 the chance costs 0.01. K5 2 to 2 and 2 to 2.
One more doubt: the clips "9" change two things at once, the lengths and the dice of the melody. If the owner hears a difference, they cannot tell which one it is. I will add clips with only the lengths changed.

## 18. Independent check: first results, and one small repair (30 December, 10:00 UTC)
Script: `scripts/check/hand.py` (our sounds beside the borders by hand; 4,878 of 5,286 sounds have a partner), `k1.py`, `k3.py`, `k3n.py`, `k6.py`.

**K1 (M): the gain is real.** r of ln(length) with the reader of the same sentence, borders by hand, 160 sentences:

| | now | new | new without the chance of a word |
|---|---|---|---|
| women (8) | 0.524 | **0.611** | **0.620** |
| men (8) | 0.555 | **0.589** | **0.606** |

All 16 readers: **+0.061 +- 0.011**, better for 15 of 16. So the network did not only learn a habit of the tool; the plan (+0.065 to +0.083) was nearer to the truth than the sound (+0.02). For sa1 and sa2: reader with reader 0.74, ours with a reader 0.58 now, 0.63 new: about a third of the way.

**K3, K4 (M): the chance of a word makes the lengths worse.** On sa1 and sa2 a reader's content words are only **0.114** (ln) away from the mean of the other 15. Ours: now 0.13, new without chance 0.13, **new with chance 0.17** (ten names for the chance). It also costs r 0.013 +- 0.002 (14 of 16 readers; 19 of 20 names and sexes). The value 0.14 to 0.16 of section 10 is what the network does not explain. A large part of this is an error of the network, and more chance does not repair an error. So the limit of K3 is missed by the frozen form.

**Repair, one number: `life.word` 0.10 becomes 0, for both persons.** Chosen on the 16 readers of TIMIT. Nothing else in the network or the engine changes. The melody keeps its dice.
**Plan of the confirmation, written before its numbers:** the 200 test sentences of section 11, form 9 with this repair against the saved answers of form 8 and 9. Limits as in section 4: Parakeet clear +1 %, in noise +2 % against now; small.en, woman, 50 sentences in noise, +2 % (the limit that was missed); UTMOS22 not under now by more than 0.1. No choice follows from these numbers: if a limit is missed, I write it down.

## 19. Independent check: result (30 December, 10:25 UTC)
All tables with borders set by hand: `data/check-hand.txt`. 16 readers, 160 sentences. "Now" is form 8, "new" is form 9 with the repair of section 18 (no chance of a word).

**Are our lengths like those of real readers? Not before, and nearer now.** The gain is real. Two of the main statements of sections 7 and 13 were not correct.

| ours less the reader of the same sentence, ln, +- standard error | woman now, **new** | man now, **new** | |
|---|---|---|---|
| vowels of small words, against all vowels | -0.21 +- 0.02, **-0.10 +- 0.02** | -0.16 +- 0.03, **-0.05 +- 0.02** | fault confirmed (16 of 16 readers); half or more is gone, not all |
| strong less weak vowels | +0.05 +- 0.03, **-0.04** | **+0.13 +- 0.04**, **-0.02** | **the old suspicion against the man was right**, only smaller than PocketSphinx said. The tool shows only half of a change in weak vowels, so it hid this |
| second stress, against all vowels | +0.14 +- 0.06, **-0.07 +- 0.06** | +0.12 +- 0.05, **+0.01 +- 0.04** | in both persons, not only the man; half as large as the tool said. The repair works; this was open in section 13 |
| SD of the consonants in a sentence | -0.11 +- 0.02, **-0.15 +- 0.01** | -0.13 +- 0.01, **-0.15 +- 0.01** | fault confirmed, **a little worse now** |
| SD of the vowels in a sentence | +0.18 +- 0.02, **+0.08 +- 0.01** | +0.13 +- 0.02, **+0.06 +- 0.02** | ours are too different, not too equal, as the tool said |
| speed (ln) | +0.08 +- 0.03, **+0.02 +- 0.03** | -0.07 +- 0.02, **-0.02 +- 0.02** | the woman was about 8 % quick, more than the 3 to 5 % of section 7 |

**"Each word has nearly the same length in each sentence" is wrong.** One and the same word (3 times or more, 40 words) changes in different sentences by SD 0.28 (woman) and 0.33 (man) now; readers 0.32 and 0.38; new 0.23 and 0.26. The measure of section 7 had our own network as the reference. Without this measure the count of section 13 "outside the readers" is 2 to 2 for the woman and 2 to 2 for the man, not 4 to 2 and 5 to 3.
**Labels:** by the rule of section 3, "vowels of small words" and "second stress" of the man were "probable" and not "proved". The hand borders now confirm both.

**Confirmation of the repair (limits of section 18; the 200 test sentences):**

| | woman now, frozen form, **repaired** | man now, frozen form, **repaired** | limit |
|---|---|---|---|
| wrong words, clear, Parakeet, % | 2.7, 2.8, **2.8** | 2.4, 3.3, **3.0** (+0.6; -0.1 to +1.5) | +1: kept |
| wrong words, speech noise 0 dB, Parakeet, % | 11.9, 10.2, **8.3** (-3.6; -5.9 to -1.4) | 14.4, 13.2, **12.4** (-2.0; -4.9 to +0.7) | +2: kept; the woman is better by more than the error |
| wrong words, speech noise 0 dB, small.en, 50 sentences, % | 17.6, 19.9, **17.1** (-0.5; -5.4 to +4.1) | 22.6, 22.0, **22.9** (+0.4; -4.8 to +5.5) | +2: kept; the frozen form of the woman missed it |
| wrong words, clear, small.en, 50 sentences, % | 5.2, 4.4, **4.0** (-1.2; -2.5 to -0.2) | 6.0, 5.7, **6.2** (+0.2; -1.4 to +1.8) | +1: kept |
| UTMOS22, 40 clips | 4.01, 4.05, **4.06** | 3.85, 3.91, **3.91** | kept |
| largest step between two samples, of the largest sample | 0.56, 0.74, **0.64** | 0.73, 0.88, **0.80** | not more than now: **missed**, by less than before; one release each |

**What was checked and is correct (M):** the 60 clips of section 12 come from their commit, byte for byte. The five sums of section 11 are right. The 116 sounds of the old persons are the same as on the join branch before the merge of this work. The wrong words of section 13 come out again from the saved texts, and 16 of 16 saved answers of Parakeet come out again from new sound. The 40 test readers are in no other file of this project. The limits of section 4 did not change after numbers.
**What cannot be checked:** sections 6, 7 and the rows 1 to 4 of section 13, because the network of the tool, its error table and the numbers of the readers were deleted.

**Repaired in this check:**
1. `new-voice-lengths.json` and `scripts/numbers.json`: the chance of a word 0.10 is now 0. The network is the same.
2. **New clips, commit 5f00e22abe97204abdfedf5a074dd02f4e06c119**: `clips/<text>-<woman8|man8|lower8>-<now|lengths>.mp3`, 60 files. In a pair only the lengths are different: same choices for pauses and melody, same loudness (0.1 dB; -24.5 to -23.4 LUFS). The old clips changed the choices too. `now` of the man has the newest sound of the join branch (without the narrow tone at 3.8 kHz). They replace section 12.
3. `../join-20261230/page.mjs`: each person is on the page two times with the same choices (`woman9` and `woman9old`), so only the lengths are different. New text. Page check: all ten persons passed (first sound after about 60 to 85 ms), `data/check-page.txt`.
4. Corrected text in sections 0, 7 and 12, and in the skill.

**For the page:** with the repair, one limit of section 4 is still missed, by a little (largest step at one release of a sound). By that rule the owner must listen before the new lengths become the normal voice. The page of `page.mjs` shows both forms, so it can go live as a comparison.

**Limits of this check.** The sample of TIMIT is 16 American readers with single short sentences, not a book. People who set borders have habits too (they give all vowels about 0.2 ln more than our plan), so I compare vowels with vowels. The chance was switched off because of these same 16 readers; the words and UTMOS22 are from other readers. Reader with reader is r 0.74 on sa1 and sa2, ours 0.63: about a third of the way is done. **Nobody has listened.**

**Next step.** The work on the lengths can stop here. The branch `wip/geckospeach-lost` measured that our own times cost 0.03 to 0.04 of UTMOS22, and the fine form of the voiced sounds (pulses of the folds, noise between the harmonics) costs the most. So for a listener the largest gain is there, not in the lengths. The owner can decide about the new lengths with five pairs of clips.
