# The end of a question: why the woman lets it fall, and a repair (started 31 December 2026, 13:16 UTC)

Branch `wip/geckospeach-ask` = `wip/geckospeach-room`. Start: the live engine `snapshots/people-live-21/engine/` (equal to that on master), persons `womandrift` and `mancalm`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 5 and all texts were written and pushed before any number of this work. I had read the numbers of the earlier work: the woman lets 18 of 32 plain yes-or-no questions go up by 2 semitones or more, the man 10 of 12, readers 64 to 74 %.

## Results in short
**No person has judged this.** M measured, R read, I inferred, N not tested.
1. **Readers** (M; 818 plain yes-or-no questions, about 200 readers): 76 % go up at the end by 2 semitones or more, about 6.5 semitones, half of them 4.6 to 10. The last strong syllable is low, then the pitch goes up to about 4 over the middle. Length and the last word change nothing. Short questions at the end ("isn't it?") 71 to 76 %; real choices ("A or B?") fall; question words 26 %.
2. **Why the woman missed** (M): the plan asked for a rise each time, but only inside the last syllable, on top of a fall that her network makes there (1 to 5 semitones). In 10 of 12 misses 1.6 to 3.1 semitones were left. A short last syllable before a voiceless sound loses more. The man has the same cause, but weaker.
3. **Repair:** `ask: true` (`scripts/engine.py`), persons `womanask` = `womandrift` + `ask`, `manask` = `mancalm` + `ask`. From the last strong syllable to the end: low, then up. Size and end height come from the text, so they differ.
4. **Test on 18 new plain questions** (M, from the sound):

| | go up | middle size, all | half are between | SD |
|---|---|---|---|---|
| readers (103 questions) | 76 (4) % | 5.7 | 2.7 and 8.3 | 4.0 |
| woman until now | 12 of 18 | 2.6 | 1.5 and 4.2 | 2.1 |
| **woman repaired** | **16 of 18** | 6.0 | 4.1 and 7.9 | 2.7 |
| man until now | 13 of 18 | 4.8 | 1.8 and 5.7 | 2.6 |
| **man repaired** | **16 of 18** | 5.3 | 3.9 and 8.9 | 3.5 |

5. **Other kinds** (M): short questions at the end 10 of 12 (woman) and 11 of 12 (man), before 2 and 3. Choices 0 of 4 as before. Question words, choices and 20 statements: the same samples as before. All 43 older persons: the same samples.
6. **Likeness** to the ten readers at most 0.33 (woman; 0.34 on questions alone) and 0.29 (man). No new clicks.
7. **One rule is not met:** words, woman, in the first set 3 wrong of 175, before 1 (allowed: 2). With more sound: 12 of 783, before 9; the difference is one word, "uncle", heard as "ankle" each time. The man loses nothing.
8. **Weak points:** both go up in 89 % of plain questions, readers 76 %; "Yes?" alone is 4 to 6 dB softer; the sizes differ less than those of readers; one change (least size 4 for "You sold the car?") came after the test and has its own small test.
9. **Page:** `bash scripts/page.sh <empty folder>`, dry, passes page-check. Not published.

## 1. Questions
1. What do many real readers do at the end of a question: share that goes up, size, where the rise starts, shape, and how does it change with the kind of question, the length and the last strong syllable?
2. Why does the woman miss her rises: not asked for in the plan, too small, too late, cut, or lost in a quiet or voiceless last syllable?
3. Can a small change in JavaScript repair this, with rises of different size, and without a change of statements and questions with a question word?

## 2. Data and measures
- **Readers:** LibriTTS (CC BY 4.0, H. Zen and others, 2019). Numbers only: tables of the melody work (`train.clean.100`, `dev.clean`, `test.clean`: words, times, four pitch points in the open part of each syllable). For the measure from the sound: the recordings of the questions of `dev.clean` and `test.clean`; they are read, measured and thrown away. ARCTIC has no questions in our 20 sentences.
- `train.clean.100` and `dev.clean`: to learn and to choose. `test.clean`: only for the comparison at the end.
- **The measure from the sound** (the same as in the earlier checks, for readers and for us): `up` = middle pitch of the last 60 ms of voice, less the lowest pitch of the last 0.3 s of voice, semitones; "goes up" = 2 or more. `end` = the same last 60 ms, less the middle of the sentence.
- **From the points:** last point less the lowest of the last eight; where this lowest point is, counted from the last strong syllable; movement inside the last syllable.
- **Kinds:** plain yes-or-no; one to three words ("Really?"); a statement with a question mark; tag; choice with "or"; a request with "please" or a name after it; question word; statement.
- Kinds with fewer than about 15 examples in the readers: published descriptions of English, marked R.

## 3. Texts (written before any number)
- `data/texts-choose.json`: 40 texts of the two earlier checks. Here I look for the cause and choose the repair.
- `data/texts-test.json`: 40 new questions, used one time at the end: 17 plain (p13 has "or not", which is not a real choice; q01 is after a statement, so with q01 18), 3 short, 2 statements with a question mark, 4 tags, 4 choices, 3 requests, 6 with a question word.
- `data/texts-statements.json`: 20 statements, some with the same words as the questions.

## 4. Rules (I keep them)
The repair (`womanask`, and `manask` if his misses have the same cause) **is good if, on the new texts, noises 5 and 6 of the engine:**
1. of the 18 plain questions the share that goes up, from the sound, is not under and not over the share of the readers by more than 2 SE of the difference, and at least 3 questions more than the person of today (for the man: not fewer than today);
2. the rises are not all equal: the SD of `up` is at least 0.6 of that of the readers, and the middle of `up` is between 25 and 75 % of the readers;
3. choices: at most 1 of 4 goes up at the end; questions with a question word and all statements have the same samples as before;
4. tags follow the readers (share within 2 SE, or the published description);
5. the highest point is not over the highest 0.5 % of the readers' questions;
6. likeness to each of the ten readers of ARCTIC 0.35 or less in three models;
7. clicks not more than 0.1 each second over today, all samples finite at all speeds and pitches; all older persons keep their samples;
8. clear sound: not more than one wrong word more than today over all 60 texts (small Whisper).
Opinion programs are only reported. If 1, 2, 3 or 6 fails: no page.

## 5. Forecasts (I, before any number)
| | forecast |
|---|---|
| readers, plain yes-or-no, go up by 2 or more, from the sound | 65 %, women 70, men 60 |
| size of the rises of those who go up, middle and 25 to 75 % | 5 semitones, 3.5 to 7.5 |
| start of the rise | in the last strong syllable, if it is near the end; the later syllables go on up |
| last syllable weak ("Tuesday") against strong ("coat") | the same share, a longer and larger rise over two syllables |
| tags | about 40 % up |
| choices | 15 % up at the end |
| question words | 25 % up |
| "Really?" and other short ones | 60 % up |
| cause of the woman's misses | the plan asks for 4 semitones, but only in the last syllable; the network and the chance of the sentence give this syllable a low place and a fall inside it that eats the rise: about 60 % of the misses. The rest: the open part of the last syllable is short or ends in a voiceless sound, so the sound shows only a part of the rise |
| the man | the same cause, seldom |
| after the repair, plain questions of the woman | 13 of 18 |
| chance that all rules are met | 60 % |

## 6. Log
- 13:20 UTC, **what readers do** (M; the rows for short questions and statements with a question mark were counted again at 13:31, because "What ...?" was among them; four points in each syllable; `train.clean.100` and `dev.clean`, 818 plain questions of about 200 readers; `scripts/readers.py`, `shape.py`, all lines in `data/readers-points.txt`, `readers-shape.txt`). "Up" = 2 semitones or more at the end, in the last two syllables.

| kind | women: number, up % | size of those, middle (25 to 75 %) | men: number, up % | size |
|---|---|---|---|---|
| plain yes-or-no | 492, **77 (2)** | 6.4 (4.5 to 9.2) | 326, **75 (2)** | 6.7 (4.6 to 10.4) |
| one to three words ("Really?") | 83, 78 (5) | 8.2 | 79, 73 (5) | 6.2 |
| statement with a question mark | 213, 64 (3) | 6.5 | 140, 56 (4) | 7.7 |
| tag ("isn't it?") | 55, 71 (6) | 7.0 | 25, 76 (9) | 6.3 |
| with "please" or a name after it | 64, 70 (6) | 4.4 | 37, 70 (8) | 5.1 |
| with "or", all | 22, 45 (11) | 6.2 | 9, 56 (17) | few |
| question word | 591, 26 (2) | 5.8 | 412, 26 (2) | 4.9 |
| statement | 15,326, 24 | 4.2 | 12,184, 20 | 4.3 |

  - **The size and the share do not change with the length** (2 to 5 syllables 79 and 73 %, over 24 syllables 79 and 76 %) and very little with the last word (small word 75 and 72 %, other word 78 and 76 %).
  - **Where:** the last strong syllable is LOW (1.8 to 3 semitones under the middle of the words before it, and flat), and the voice goes up after it. If the last syllable is the strong one, all of the rise is inside it: parts of the way at its four points 0, 0.1, 0.7, 1 (women), 0, 0.2, 0.9, 1 (men). If a weak syllable follows ("Tuesday"), that one is already half up at its start, and its second half is flat and high: 0.5, 0.8, 1, 1. With two weak ones the middle one is at a third of the way.
  - **The end is high:** 3.8 to 5 semitones over the middle of the words before it (10 to 90 %: -1 to +9). From the low to the end: 5.4 if the last syllable is strong, 7.1 if one weak syllable follows. Low and end belong together only in part (r 0.65): so readers change the height and the size.
  - Those that do not go up end 3.3 to 3.7 under the middle: a real fall, not a flat end.
  - "or": all nine or ten real choices ("Is he tall or short?", "Shall we walk along the Embankment, or go somewhere on the Underground?") fall by 4 to 10 semitones under the middle; those that go up are not choices ("a sharp flashlight or two?"). Few examples.
  - R: 410 yes-or-no questions of telephone talks: about 90 % end high, about 80 % have exactly this form, a low strong syllable and then up; falling ones are seldom real questions ([Hedberg, Sosa and Görgülü 2017](https://www.sfu.ca/~hedberg/Hedberg_Sosa_Gorgulu_2017_PolQ_INTONATION_CLLT%20copy.pdf), the shares as given by [Wikipedia](https://en.wikipedia.org/wiki/Boundary_tone), not read in the paper). R: a choice question goes up on the first part and falls at the end ([Pruitt and Roelofsen 2013](https://direct.mit.edu/ling/article/44/4/632/551/The-Interpretation-of-Prosody-in-Disjunctive), [Biezma and Rawlins 2015](https://compass.onlinelibrary.wiley.com/doi/10.1111/lnc3.12161)). R: a tag goes up if the speaker is not sure, and falls if he only wants agreement (school books; no numbers found).
  - From the sound, with the measure of the earlier checks (`dev.clean`, 79 plain questions): women 76 (7) %, men 83 (6) % go up; size 6.1 (4.6 to 10.1) and 7.1 (4.7 to 9.6); SD of "up" 4.0 and 4.8.
  - A correction of section 3: p13 ("... or not bother with the car") IS a choice between two actions. So the engine lets it fall, and I count it as a miss.
- 13:22 UTC, **why the woman misses** (M; 22 plain questions of the choice set, `scripts/end.mjs`, `show.py`). She misses 12, the man 4.
  1. **The rise is always asked for, but the network says the opposite in the same syllable.** The engine adds 4 semitones inside the LAST syllable only. The network gives this syllable a fall of 1 to 5.4 semitones of its own ("coat" -4.9, "receipt" -5.4, "tea" -3.8). What is left in the plan is 1.6 to 3.1 in ten of the twelve misses, and only the part in the last 60 ms is that high.
  2. **The syllable is put low:** in all misses its middle is under the middle of the sentence, by 0.1 to 5 semitones. So also a small rise ends LOW (end: -4.6 to +1; readers +4). That is the end of a statement.
  3. **Lost in a short last syllable:** in "Norwich" and "minute" the plan has 5.2 and 3.6 semitones, but all in 51 and 67 ms of voice before a sound without voice. The sound shows 0.3 and 1.1. Readers do not do this: they start the rise in the syllable before. The man's "Norwich" is lost for the same reason (plan 5.8, sound 0.1).
  4. Not the cause: no question of these 22 was without the wish for a rise, and none was cut by the limits of the pitch program. In tags ("doesn't it?") nothing is asked for: 0 of 2.
  The man has the same cause; his network says a smaller fall (-3 to +4.5), so he misses less.
- 13:26 UTC, **the repair** (`scripts/engine.py`: one method of 15 lines, `goUp`; persons `womanask` = `womandrift` + `ask: true`, `manask` = `mancalm` + `ask: true`). In a question for yes or no the pitch from the last strong syllable to the end follows the form of the readers: low, then up, high at the end. The height of the end (4, SD 3 semitones over the words before) and the size (7.2, or 5.6 if the last syllable is strong, SD 3.4; three quarters of it before "please" or a name) are drawn from the text, with limits, so each question has its own rise and the same text always sounds the same. Tags go up in 7 of 10. Choices, question words and statements do not change. I do not let a plain question fall on purpose, although a quarter of the readers' do: a fall is right only with a reason that our voice does not know (I). Instead some rises are small and end high.
- 13:32 UTC, **the choice of the numbers** (M). (1) The points of the engine for 2,914 questions that readers of `train.clean.100` and `dev.clean` said (`scripts/many.py`), plain ones: size of the rises, 25, 50, 75 %: woman before 3.1, 4.5, 6.2, now **4.6, 6.4, 8.4** (readers 4.5, 6.4, 9.2); man before 4.0, 5.5, 7.4, now 4.9, 6.7, 8.6 (readers 4.6, 6.7, 10.4). End over the middle 4.1 for both (readers 4.1 and 4.3); the woman had 2.0. Up in 96 and 94 % (readers 77 and 75 %). A first form had an SD of 2.4 semitones; I made it wider (now 2.7 and 3.0, readers 3.9 and 4.5). (2) The 22 plain questions of the choice set, from the sound (`data/choose.txt`): the woman **21 of 22** (before 10), the man 22 (before 18).
  In the points the woman of today goes up in 84 % of these questions, in the sound of my texts in 45 %: her small rises are lost between the plan and the ear. So the points alone are not a good test.
- 13:33 UTC, **frozen; forecasts for the test (I):** woman today 9 of 18 plain questions, repaired 16; man today 14, repaired 16; SD of "up" 2.7; tags 3 of 4; choices 0 of 4; likeness under 0.35 with 0.01 to 0.02 more than today; no wrong word more; opinion programs 0.03 to 0.08 lower in the questions.
- 13:35 UTC, **the test** (M, noises 5 and 6, from the sound; `data/test.txt`, each question in `data/test-each.txt`; readers: 103 plain questions of `test.clean`).

| 18 plain questions | go up by 2 or more | size of `up`, all: 25, 50, 75 % | SD | end over the middle, middle value |
|---|---|---|---|---|
| readers, women and men | 78 of 103, **76 (4) %** | 2.7, 5.7, 8.3 | 4.0 (women 3.4, men 4.7) | 3.2 |
| woman until now | 12 of 18, 67 (11) % | 1.5, 2.6, 4.2 | 2.1 | 0.2 |
| **woman repaired** | **16 of 18, 89 (7) %** | 4.1, 6.0, 7.9 | 2.7 | 2.2 |
| man until now | 13 of 18, 72 (11) % | 1.8, 4.8, 5.7 | 2.6 | 1.7 |
| **man repaired** | **16 of 18, 89 (7) %** | 3.9, 5.3, 8.9 | 3.5 | 4.3 |

  - The two that do not go up: p13, a choice, falls for both; "Was the museum open yesterday?" (woman) and "Do I look tired to you?" (man) got a small rise with a high end.
  - Tags: woman 2 of 4, man 3 of 4 (before 1 and 1); readers of `test.clean` 7 of 8, of the larger set 71 to 76 %. Three words or less: 3 of 3 for both. Statements with a question mark: woman 2 of 2, man 1 of 2. Requests: 2 and 3 of 3.
  - **Choices 0 of 4, question words and all 20 statements: the same samples as before**, also byte for byte. Statements that go up: woman 1 of 20 as before, man 0. (In this measure 27 to 31 % of the readers' statements go up, ours are too calm; that is another work.)
  - Highest point: 9.5 (woman) and 10.9 (man) semitones over the middle of the person, readers' highest 1 % is 12.
  - Clicks each second 0.093 against 0.091 (woman), 0.013 and 0.013 (man); spikes and the highest sample the same (`scripts/faults.py`).
  - **Points 1, 2, 3, 4, 5 and the clicks of 7 are met.** The woman until now was better on these texts (12 of 18) than on the earlier ones (18 of 32), so the step is smaller than it looked: 4 questions more. The larger change is the size: middle 2.6 to 6.0.
- 13:44 UTC, **a change AFTER the test, for a reason that I can see in the texts, not in a score** (M, I): a statement with a question mark, or a tag that goes up, is a question only by its rise. Three of these got the smallest size ("You sold the piano?" of the man 4.8 before, 1.8 now; "The soup is too salty, isn't it?" 1.2). That is worse than before. Now the least size is 4 semitones there; for the plain questions it stays 1.5, their samples do not change. Test on 16 more texts, written before their numbers (`data/texts-second.json`): 8 such statements, 8 tags. *Forecast (I):* statements 8 of 8 go up, before 5; tags 6 of 8, before 1. Rule: statements at least 7 of 8, tags 4 to 8 of 8.
  - **Result** (M, both noises, `data/test-second.txt`): statements with a question mark: woman 8 of 8, man 8 of 8, but until now they were 8 and 8 also: *the forecast 5 was wrong, today was better here.* The smallest is now 4.2 (woman; before 2.0) and 3.3 (man; before 2.2). Tags: woman 6 of 8 (before 1), man 7 of 8 (before 2). The rule is met. With the 4 tags of the test, made again with the last engine (4 of 4 for both): 10 of 12 and 11 of 12 (before 2 and 3). This is over the 71 to 76 % of the readers and the 70 % that the engine draws; with 12 texts chance alone can do this.
  - Of the 40 test questions only g01, g03 (woman) and d01, g01, s01 (man) changed; the 18 plain questions keep their samples, so the test above stays valid for the last engine.
- 14:02 UTC (M): **older persons:** 43 persons, 118 comparisons, 0 with other samples. The two new persons: 234 sounds at 5 sample rates, 3 speeds, 3 pitches and with odd texts, all finite. **A fault that I leave:** the word "Yes?" alone gets 4 to 6 dB quieter (woman; man only at the highest pitch), because it starts low. The rise is clear, but the word is soft (`scripts/same.mjs`). One vowel alone ("A?") also, at one speed.
- 14:02 UTC (M): **page** (`scripts/page.sh`, `page.py`): page-check run four times. Three runs pass; in one, with a load of more than 5 on 4 cores, the first press of one person took 365 ms (goal under 300). With less load all presses took 133 to 172 ms.
- 14:39 UTC (M): **likeness of the woman** to the nearest of the ten readers, three models. Over the 60 texts: 0.23, 0.33, 0.17 (until now 0.23, 0.34, 0.18). Over the 40 questions alone: 0.25, 0.34, 0.18 (until now 0.26, **0.352**, 0.20). The rule (0.35 or less) is met, near the limit in one model. My forecast "0.01 to 0.02 more" was wrong: it goes down a little.
- 15:31 UTC (M): **likeness of the man**, 60 texts: 0.20, 0.29, 0.16 (until now 0.21, 0.30, 0.17). Met.
- 15:31 UTC (M): **words in clear sound** (small Whisper, the 29 texts that changed, 175 words, noise 5; `data/words.json`): man 1 wrong, as before. **Woman 3 wrong, before 1: rule 8 (not more than one more) is NOT met, by one word.** New: "uncle" heard as "ankle", "ferry" as "fairy". Both are the last strong syllable, which is now lower. This rule does not stop the page (section 4), but it can be a real loss. **More sound, rule before the numbers:** the same 29 texts and the 16 of the second set, noises 7, 8 and 9, woman until now and repaired (3 times 45 texts, about 800 words). The loss is real if the repaired woman has over 1 % more wrong words. *Forecast (I):* 0.5 % more.
- 16:21 UTC (M): **the larger check of words** (`data/words-more.json`): woman until now 9 wrong of 783, repaired 12: 0.4 % more, under the limit of 1 %. It is one word in all three noises: "You've met my uncle" is heard as "ankle". "Fairy" for "ferry" did not come back. The three noises give almost the same answers, so this is a check of 45 texts, not of 135.
- 16:37 UTC (M), **opinion programs, only a report** (the 29 texts that changed, noise 5): UTMOS22 woman 4.12 to 4.09, man 3.88 to 3.83; SCOREQ 4.29 to 4.22, 4.16 to 4.17; DistillMOS 3.89 to 3.84, 3.87 to 3.86; DNSMOS (overall) 2.83 to 2.84, 2.87 to 2.90. So 0.03 to 0.07 lower for the woman, 0.05 lower to 0.01 higher for the man in the first three, near the forecast. These programs are known to like questions that fall. NISQA was not run.
