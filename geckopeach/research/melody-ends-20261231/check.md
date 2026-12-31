# Independent check of the ends of statements (started 31 December 2026, 21:01 UTC)

By an assistant that did not write this work. Branch `wip/geckospeach-ends-check` = `wip/geckospeach-ends` (e4a12d637). Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged these voices. Only the owner's ear decides; a computer score never proves a good voice.**
I had read the record [README.md](README.md), all its numbers and scripts, before I wrote this. Sections 1 to 5 were written and pushed before any number of this check.

## Results in short (31 December, 21:33 UTC)
**No page now: right. But the reason in the record is the weak one, and "the share of ends is right" is only true for the pitch points at one limit.** The form has two faults that the record did not see, and in the recordings of new readers the programs find a small loss. The live melody stays.

| claim of the record | verdict | what I measured (M; 66 new readers, new texts) |
|---|---|---|
| 1. Share of ends right in all ten groups | **holds in part** | points, limit 2: woman 25 % (readers 21), man 18 (21), nine of ten groups; woman with 16 to 30 syllables +9.6 (2.2). **With a limit of 1.5: woman 51 %, readers 26.** One woman's statement in five ends just under the limit (readers 2 %) |
| the same, in the sound | **woman holds, man does not hold** | woman 17 to 24 % (readers 21); man **8 to 9 %** (readers 18 to 35). Only a third of his rises arrive in the sound. The record did not test this for normal statements |
| "said ...": 43 and 36 %, readers 44 and 40 | **does not hold** on other readers | test readers: form 56 and 45 %, readers 32 and 26. **And the rises are too large:** 4 semitones or more in 47 and 46 %, readers 16 |
| 2. Measures outside, of 66 | **holds** | 2 (today 19) |
| 3. Words in noise | not shown | nobody tested this form |
| 4. Short answers | **holds** that the limit was not fair; nearly no change | |
| 5. Recordings: no loss | **does not hold** | -0.039 (0.018); with the author's clips -0.028 (0.010). ARCTIC -0.008: his number is right |
| 6. Likeness | holds (he: not tested) | 0.31 and 0.28 |
| 7, 9. Clicks, older persons, questions | **holds** | 94 comparisons, 14 questions alone and 14 in paragraphs: the same |
| 8. First sound | holds at full speed; slow processor not tested by me | the melody costs four times more time |
| 10. "Too small to hear" | numbers **hold**, the conclusion is **not shown** | 1.16 semitones. But 51 and 43 % of the book paragraphs have an end that goes up now and is 3 semitones or more higher. Earlier melody steps that went live were as small (1.2 and 1.4) |
| "The text decides, no lot" | **holds in part** | another seed changes the end of 16 to 18 % of the statements |
| Everyday texts change nearly nothing | **holds in part** | 3 and 4 of 38 statements in 8 everyday paragraphs; closed lists go up by 6 to 8 (points) |
| No page, no pairs | **right** | the job wanted this when a rule fails |

**Publish: no.** If somebody takes this up again, change first: (1) a highest size for a rise that won the vote, and other limits after "said ..."; (2) an end without a rise must really fall, not stop at 1.9; (3) make the man's rises arrive in the sound, and choose from the sound; (4) more readings, or a vote without a lot; (5) words in noise, recordings again; (6) count "can it be heard" by paragraph. I agree with the author: no more work on this by rule now. If the owner wants to hear the idea once, take a book paragraph, and say that it is a trial with known faults.

## 1. The question
The record says: the share of ends can be made right (form `vote`), but the change is too small to hear, so no page and no pairs, and the live melody stays. Is each number right for other readers and texts, and is the "no" a good "no"?

## 2. Seen by reading, before any number (R)
1. **Rule 10 and rule 1 pull against each other.** Rule 1 wants 20 to 25 % of the ends to go up. Rule 10 wants a syllable that differs by 3 semitones in 50 % of the statements. A form that is right by rule 1 changes only 24 % of the ends much. `mpc1`, with two times too many rises, also gets only 14 %. So rule 10 asked nearly for the impossible; "fails by far" says little about an ear.
2. A listener hears a paragraph, not a statement. The right count is: how many paragraphs have one end or more that differs clearly?
3. **"No lot" is only true for the same text at the same place.** The vote is the share of 32 drawn readings, over a limit near 0.4. Its own error by chance is 0.09. Near the limit the draw decides. The record does not count how often.
4. The readers of `dev.other` and `test.other` were seen before by the older check, and `cap` was looked at there. The author chose on `dev.clean`, but knew this. I take other readers.
5. The claim "said ..." was counted on `dev.clean`, where the limits were chosen, not on the test readers.
6. The rule of the share uses one definition of "up" (pitch points, 2 semitones over the lowest point of two syllables), and the form holds an end that does not go up under 1.9 of just this number. So the form is made for the definition. A share from the sound, with another definition, is the real test.
7. Rule 5 is met by 0.0004. In paragraphs, where the change can be heard best, the loss is -0.035 (0.010), over the limit.
8. Words in noise and likeness were not tested; so the form is not ready for a page, whatever rule 10 says.

## 3. Tests
**New readers**: `train.clean.360` and `train.other.500` of LibriTTS (not in the learning of any melody network here, which used `train.clean.100`; not used by the author or by the older checks). About 40 or more readers, one block of 100 recordings each. Texts and pitch only.
- **A. The author's own files again** with my code: the table of 8,314 statements, "said", 9 to 16 %, 1.1 semitones, the recordings.
- **B. Ends of the new readers' statements, in the engine, from the points**, by length; my code. Then distributions: size of the rise, height of the end, movement in the last syllable, place in the paragraph.
- **C. From the sound**: recordings and our sounds of the same texts, one measure for both (my own: pitch of the last voiced 80 ms less the lowest pitch in the last 0.4 s of voice, and other limits 1, 2, 3, 4 semitones). At least 150 statements for each sex.
- **D. How much is chance?** The vote again with other seeds: how many statements change their end. And the same text at another place.
- **E. Can it be heard?** By paragraph: share of paragraphs with one or more ends that differ by 3 semitones. The same distance for pairs with a known size: today's melody against the melody of the real reader; persons on pages that are live already.
- **F. Middle of the statement and joins**: size of the movement and largest step away from both ends; step from the end of a statement to the start of the next, against readers. Statements like questions: end up by 4 or more and over the middle; and how many statements end as our own yes-or-no questions do.
- **G. Strange and everyday texts** (`check/data/texts-check.json`): one word, lists, quotes, ten short statements in a row, numbers, names, everyday paragraphs. From points and sound; peaks, clicks, not-finite numbers.
- **H. Recordings** of the new readers: 24 single statements and 24 clips from paragraphs (only clips that change), three judges, new less today.
- **I. Engine**: older persons and questions the same samples (my texts); likeness to the ten readers.
- **J. Page and pairs**: there are none. I only look if this is what the job asked for.

## 4. Rules (I keep them)
- **Share holds** if on the new readers, points: for all lengths together within 6 points of the readers for each sex, and no length group over the readers by more than 6 points and 2 SE. **From the sound**: all lengths within 8 points of the recordings at the limit of 2 semitones.
- **"The text decides" holds** if under 10 % of the statements change their end with another seed; holds in part 10 to 25 %; over that it does not hold.
- **"Too small to hear" holds** only if in under a third of the book paragraphs of 4 or more statements an end differs by 3 semitones or more. If more: not shown (only an ear can say).
- **New fault**: statements like questions more than readers by 2 SE and 3 points; the middle or a join outside 5 to 95 % of the readers where today's voice is inside; a sound that is not finite or a click rate over today by 0.1 each second.
- **No loss in recordings**: mean of three judges -0.02 or higher; does not hold if under -0.02 and under 0 by 2 SE.
- **"No page now" is right** if any rule of the job fails for a good reason, or a needed test was not made. I say apart if a small trial for the owner's ear is worth making.

## 5. Forecasts (I, before any number)
| | forecast |
|---|---|
| A | all numbers the same to 1 point |
| B: share up, readers / new, woman; man | 24 / 26; 18 / 18; no group fails |
| B: end over the middle, readers / new | 11 % / 2 % |
| C: from the sound, readers / today / new, woman; man | 25 / 5 / 20; 18 / 2 / 12 |
| D: other seed changes the end | 18 % of the statements |
| D: the same text at another place | 20 % |
| E: book paragraphs of 4 or more with an end that differs by 3 semitones | 65 % (woman), 50 % (man) |
| E: today against the real reader, RMS | 3 semitones |
| F: the middle | movement 10 % larger; nothing outside |
| F: like a question | 2 %, readers 5 % |
| G: everyday paragraphs with a changed end | 15 % |
| H: single / paragraphs | -0.01 / -0.02 |
| I | the same samples; likeness 0.33 to 0.36 |
| "no page now" is right | 85 % |

## 6. Log
- 21:01 UTC, rules pushed. 21:06 UTC, **A, the author's files again** (M, own code, `check/scripts/again.py`, `check/data/again.txt`; 8,314 statements). **The numbers are right:** readers, today, new: woman 25, 2, 26 %, man 19, 1, 18 %; RMS difference 1.15; both limits of rule 10 in 16 and 9 to 14 %; recordings -0.0196 (0.009), ARCTIC -0.008 (0.005), clips from paragraphs -0.035 (0.010); less `mpc1` +0.018 (0.006). **But two things are not as the record says:**
  1. **"Said ..." does not hold on the readers of the test.** The record counted it only on `dev.clean`, where the limits were chosen (readers 44 and 40 %, form 43 and 36 %). On the test readers, with the same list of words: readers **32 (2.3)** and **26 (3.1)** %, the form **56 (2.5)** and **45 (3.6)** % (402 and 196 statements). In all others readers 25 and 19 %, the form 23 and 16 %. So after "said" the form goes up nearly two times too often.
  2. **The share is right only at the limit of 2 semitones, the number that the form is built on.** The form presses each end without a vote under 1.9; so 19 % of the woman's statements end with a rise of 1.7 to 1.95 (readers 3 %; man 8 and 2 %). Share of ends that rise by more than ...:

| more than | woman: readers, today, new | man: readers, today, new |
|---|---|---|
| 1 | 40, 21, **72** | 28, 6, **47** |
| 1.5 | 31, 8, **52** | 23, 2, 30 |
| 1.85 | 27, 3, **41** | 20, 1, 23 |
| 2 | 25, 2, 26 | 19, 1, 18 |
| 3 | 16, 0, 20 | 13, 0, 11 |
| 4 | 11, 0, 11 | 9, 0, 6 |

  So with a limit of 1.5 every second statement of the woman goes up, as in `mpc1` with a limit of 2. An ear does not know the limit of 2.
- 21:10 UTC, **D, chance** (M; `check/scripts/points.mjs`, `chance.py`, `check/data/chance.txt`; 300 texts for each person, the vote drawn with four seeds): the share stays the same, but **the draw decides much**. Two draws do not agree in 18 and 16 % of the statements (woman, man); if one draw goes up, another does so in only 65 % (woman). 41 % of the votes lie within one error of the limit. So "the text decides, no lot" **holds in part**: the same text at the same place gives the same sound, but a third of the rises comes from the 32 draws and not from the text. A repair is cheap in idea and dear in time: more readings.
- Same time, **G, my everyday and strange texts** (M, points; `check/data/texts-check.txt`). Up by 2 or more: in 8 everyday paragraphs 3 (woman) and 4 (man) of 38 statements (today 1 and 0); ten short statements in a row 0 and 1 of 30 (today 0 and 1); one word and short answers nearly as today. **Closed lists end with a large rise:** "... onions, and a bag of flour." +7.7 and +7.2, "Red, green, blue, yellow." +6.0 and +8.6 (today 0.7 to 2.0). This is looked at with the readers next. In everyday paragraphs a point of the last syllable differs by 3 semitones or more in 11 and 10 of 38 statements, also where nothing goes up.
- 21:17 UTC, **a new fault after "said ..."** (M, the author's points of the test readers, `check/scripts/lists.py`, `check/data/kinds.txt`). With "said", "replied" ... in the last five words (262 and 121 statements) not only the number, but also **the size** is wrong: up by 4 semitones or more: readers 16 %, the form **47 %** (woman) and **46 %** (man); up by 6 or more: readers 6 and 10 %, the form **27 and 36 %**. (Example: "I have never seen it before," said the driver: +9.4 and +9.8.) These are just the places that can be heard. Nothing in the form limits a rise that won the vote. Closed lists ("a, b, and c", 38 and 34): woman 32 % up (readers 21), by 4 or more 18 (6) % (readers 3 (3)); man 6 % (12): no clear fault.
- Same time, **new readers** (M): 48 blocks of `train.clean.360` and `train.other.500`, 4,609 recordings, **66 readers** (43 women, 23 men), none of them in the learning, in `dev.clean`, `test.clean` or in the readers of the older check. (I planned 64 blocks; the server limited me.)
- Same time, **E and F, paragraphs of the new readers in the engine** (M, points; 146 paragraphs woman, 42 man, with 4 statements or more; `check/scripts/paragraphs.py`, `check/data/paragraphs.txt`):
  - with one end or more that goes up now and not today: **55 (4) and 52 (8) %**; and its last point is 3 semitones or more higher: **51 (4) and 43 (8) %**; a point of a last syllable that differs by 3 or more: 94 and 81 %. **So by my rule "too small to hear" is not shown for paragraphs from books.** The rule of the record counted single statements, and it wanted a large change in half of them.
  - ends that go up in a paragraph, new: none in 42 and 48 %, today none in 93 and 98 %. Two rises one after the other in 14 and 5 %.
  - join to the next statement (its start less the end before): new 5.2 and 5.4 semitones, today 6.2; readers 1.0 to 5.5 and 1.2 to 6.5 (5 to 95 %). Better, and for the woman now inside. The middle of the statement: inside the readers, nearly as today. No new fault here.
- 21:24 UTC, **B, new readers, from the points** (M; 2,230 and 1,011 statements alone in their recording; `check/scripts/share.py`, `check/data/share.txt`). Up by 2 or more, readers, today, new: woman **21, 1, 25 %** (+3.8 (1.2)), man **21, 1, 18 %** (-3.2 (1.6)). By length one group is over by my rule: woman, 16 to 30 syllables, 20 % and 30 %: **+9.6 (2.2)**; nine of ten are right. So the share **holds** for all lengths together, and it holds in part by length. The faults seen in the author's files are here again: rises of 1.7 to 1.95 in 20 and 8 % (readers 2 and 2 %), over 1.5: woman 51 % (readers 26), man 30 % (26); after "said" the woman 46 (4) % (readers 27 (4)), by 4 or more 35 % (14 %); man 45 and 41 %, 31 and 24 % (58 statements: no clear difference). Readers themselves differ much: 5 to 46 % (5 to 95 % of the women). Like a question (up by 4 and over the mean): 1 % (readers 3 and 6 %): no fault.
- 21:24 UTC, **C, from the sound: for the man most rises do not arrive** (M; 170 statements for each person, the recordings of the new readers and our sound, one measure for all; `check/scripts/sound.py`, `heardends.py`, `heardends2.py`, `check/data/ends-sound.txt`). My first measure gave the men of the recordings 35 %; that is too many, because creak at the end makes jumps of the pitch. So, **after I had seen this**, I made a second one: one pitch track for all, and also without the ends that have a jump. Up by 2 or more, %, readers, today, new:

| | first measure | second, all | second, no jumps | the points, the same statements |
|---|---|---|---|---|
| woman | 21, 9, **17** | 21, 6, **24** | 12, 6, **26** | 22, 1, 28 |
| man | 35, 5, **8** | 29, 2, **9** | 18, 0, **8** | 23, 0, 26 |

  **Woman: holds** by my rule in the first two. **Man: does not hold** in any of the three. Of his 44 rises in the points only 32 (7) % are a rise of 2 in the sound (middle 3.4 semitones in the points, 1.2 in the sound); of those of the readers 72 (8) %. In statements of 16 syllables and more his sound goes up in 1 to 2 %, readers 20 to 38 %. The woman: 71 (7) %. The record tested the sound only in short answers (man 1 of 38; points 5), and did not say that the share of normal statements is not proved in the sound. Why the rise gets lost (weak voice in the last 60 ms?): N.
- 21:31 UTC, **the 66 measures on the new readers** (M, 60 readers with 20 sentences or more; `check/data/measures.txt`): outside today 19, `mpc1` 1, `vote` **2**. **Holds**, for a third group of readers. Likeness with the reader today 0.55 and 0.53, new 0.57 and 0.54.
- Same time, **E, is 1.1 semitones small?** (M, `check/scripts/size.py`, `check/data/size.txt`; middle of the statements). New less today 1.16. For comparison: the step to the melody of `manboth`, which went to a live page (`mansharp` less `manboth`), 1.20, largest syllable 2.0; the woman the same step 1.37, 2.5; a drawn reading (`tune`) less today 2.7 to 2.9; a real reader less today 3.2 to 3.3. Both limits of rule 10 are met in only 13 and 28 % for the two steps that did go out. So the number of the record is right, but by rule 10 earlier melody changes would not have gone out either.
- Same time, **I, engine** (M): 47 older persons, 94 comparisons with other texts and another noise: all samples the same. 7 questions alone: the same samples; the same 7 inside a paragraph: the same points and levels; all 42 statements changed. **Faults** (48 kHz, 236 s for each voice, `check/data/faults.txt`): highest 0.66 and 0.95 (today 0.68, 0.94), level within 0.2 dB, nothing that is not finite, spikes each second 0.119 (today 0.144) and 0.246 (0.182): under my limit of +0.1.
- Same time, **G from the sound** (M, 55 texts, noise 22): the end of the text goes up by 2 or more: everyday paragraphs woman 0 of 8 (today 0), man 1 (2). "... and a bag of flour." +3.3 and +4.3, "Red, green, blue, yellow." +3.3 and +5.4, "said the driver" +4.8 and +6.0.
- Same time, **J, page and pairs**: there are none, as the job wanted when a rule fails: right. I put the two persons into a copy of the live page and ran `page-check.mjs`: all passed in the second run (first sound 129 to 157 ms); in the first run, on a busy machine, one of three starts of the man took 380 ms. The melody costs about four times more time than today's (75 s and 20 s for 163 paragraphs in Node), which one hears only with a slow processor.
- 21:33 UTC, **H, recordings of the new readers** (M; 48 clips, 35 readers, WORLD, only the pitch changes; `check/data/opinion.txt`). New less today, UTMOS22, SCOREQ, DistillMOS, mean (SE over the readers): -0.024, -0.023, -0.069, mean **-0.039 (0.018)**; 24 single statements -0.062 (0.027), 24 clips from paragraphs -0.015 (0.009). The middle clip has -0.029, 31 of 48 are lower; without the two highest and two lowest -0.030. **By my rule "no loss" does not hold.** The author's 60 clips and mine together (108 clips, 76 readers): **-0.028 (0.010)**, paragraphs -0.024 (0.007). It is small, and these programs like ends that fall; it does not say what a person hears.
- Same time, **likeness of the voice** (M, 60 sounds for each voice, three models; the author had not tested it): woman 0.31 or less, man 0.28 or less, the same as today (limit 0.35). Holds.
- **Not tested by me: words in noise for this form; what a person hears.** My sounds are deleted.
- **My forecasts.** Right: the shares in the points, the chance (18 %), the paragraphs (I said 65 and 50 %; it is 69 and 71 % for any syllable, 51 and 43 % for a higher end), the middle, the samples, the likeness. Wrong: the sound of the man (I said 12 against 18 %; it is 8 or 9 against 18 to 35), the recordings (-0.015; it is -0.039), "said ..." and the crowd of rises just under 2 (I had no number for them).
