# Are the lengths of our sounds like those of real readers? (started 30 December 2026, 06:21 UTC)

Branch `wip/geckospeach-beat`, from `wip/geckospeach-join` (effe53c82). M measured, R read, I inferred, N not tested. **No person has judged anything here. Computer scores do not prove a good voice.** No sound of a reader or of Kokoro is in the repository.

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
