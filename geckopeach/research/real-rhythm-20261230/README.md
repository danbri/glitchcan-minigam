# Rhythm and melody against real readers (started 30 December 2026, 01:14 UTC)

Branch `wip/geckospeach-rhythm2`, from `wip/geckospeach-readers` (a929b6c4e). M measured, R read, I inferred, N not tested. **No person has judged anything here. Computer scores do not prove a good voice.** No sound of a reader or of Kokoro is in the repository.

## 1. Task 1: is the measure of the faults fair?
The independent check (`../real-readers-20261229/README.md`, section 14, and `data/check/all.json` there) found that our lengths of the sounds are less like the mean reader than any reader is, and other faults of rhythm and melody. I read its numbers before I wrote this plan.

**The danger.** The borders of the sounds of the readers come from laying our sound on theirs. So all readers share the errors of one method and one template. This alone can make the readers look alike and us different. It can also do the opposite (the borders of the readers move to ours).

### Persons (all say the same texts)
| group | who | texts |
|---|---|---|
| VCTK 0.92, microphone 2 (CC BY 4.0, R) | USA and Canada: 22 women, 7 men (the comparison group); Great Britain and Ireland, Australia: 12 women, 14 men (only to see what an accent costs) | the 24 shared sentences (3 to 34 words) |
| LibriTTS dev.clean and test.clean (CC BY 4.0, R): readers of whole books | 13 women, 6 men | 12 sentences of each, 5 to 18 words; each sentence has one reader |
| ours | woman `airreal`, man `presentreal`, folds `breath` | all; the woman says the texts of the women, the man those of the men |
| Kokoro (Apache-2.0), speed 1, with the words and stresses of our front end (`kok.py`), as when it taught our networks | af_heart, am_michael | the same |

### Borders
- **own:** the times that made the sound (ours: the score, +11 ms; Kokoro: its own steps of 25 ms).
- **laid on ours:** the method of the check (`lay.py`), template = our old form of the same sex. Ours: template = our other person.
- **laid on Kokoro:** the same method, but the template is Kokoro (same sex) with its own steps. Ours and the readers are both laid on it. So the template is not ours.
- **PocketSphinx** (BSD licence, model en-us, a recogniser of 2011 to 2015 that never heard our voice, 10 ms steps): forced to the same sounds, a pause is free between words. Readers, ours and Kokoro in the same way. **This is the main result**, because all persons get the same treatment by a tool from outside.
- The error of each method: against the own borders of ours and of Kokoro.

### Measures
1. Length of each sound (ln, less the mean of the sentence) against the mean of the readers (each reader against the mean of the others): correlation r. The same for vowels only, consonants only, and whole words (words need few borders). And the correlation of two single persons, which I can also do on LibriTTS (one reader against ours, one reader against Kokoro).
2. Where the difference is: mean of (ours less mean reader) for groups of places: last vowel and last consonants of a sentence, before a comma, function words, weak vowels (stress 0), strong vowels, groups of consonants, single sounds. Size in % and in standard deviations of the readers.
3. Last vowel against the others; speed (sounds for 1 s, without pauses) from sentence to sentence (SD of ln); also only the part that is not common to all readers.
4. Pauses: only at borders of words, 100 ms or longer, quieter than 32 dB under the loud parts: % of the time, number at a comma, number at other places, length.
5. Melody in semitones: mean step from vowel to vowel, last vowel, movement inside a vowel, height from sentence to sentence, SD in a sentence, likeness to the mean reader. **Control for creaky voice:** a creaky last vowel has no pitch or a wrong one, and the check then took an earlier vowel. So I count the last vowels without pitch, and compare only the same places.
6. Distance between the vowels (32 mel bands), with each kind of borders.

### Rules, written before the first number of this work
- **A fault remains** if our value is outside the 5 to 95 % range of the comparison group (men: outside the lowest and highest of the 7) with PocketSphinx borders and with the borders laid on Kokoro (measures without borders: the pitch and the pauses in the form above), **and** on LibriTTS it is outside the middle half (25 to 75 %) of the readers on the same side.
- **Kokoro has it too** if Kokoro is outside the same range on the same side, or has more than half of our distance from the middle.
- r of ours counts as "low by method" if the distance to the middle reader becomes less than half with PocketSphinx.
- Limits of trust: 7 men are few. The mean reader is not a good reader. VCTK reads lists of sentences in a flat way.

### Forecasts (I)
| | forecast |
|---|---|
| r of the lengths with PocketSphinx | readers 0.80 to 0.85, ours 0.70 to 0.75, Kokoro 0.75 to 0.80; so about half of the difference is the method |
| r of whole words | ours nearer to the readers than for sounds |
| last vowel of the woman too long | remains, and Kokoro has it |
| speed too equal from sentence to sentence | remains, Kokoro has it |
| too many pauses | half of it remains against LibriTTS: VCTK sentences are short |
| last vowel of the man too low | half of it is creaky voice of the readers |
| steps of the melody of the man too large | against LibriTTS it does not remain |
| distance between the vowels of the man | half is the blur of the borders |
