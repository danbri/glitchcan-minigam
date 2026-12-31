# The end of a question: why the woman lets it fall, and a repair (started 31 December 2026, 13:25 UTC)

Branch `wip/geckospeach-ask` = `wip/geckospeach-room`. Start: the live engine `snapshots/people-live-21/engine/` (equal to that on master), persons `womandrift` and `mancalm`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
**No person has judged this. Only the owner's ear decides; a computer score never proves a good voice.**
Sections 1 to 5 and all texts were written and pushed before any number of this work. I had read the numbers of the earlier work: the woman lets 18 of 32 plain yes-or-no questions go up by 2 semitones or more, the man 10 of 12, readers 64 to 74 %.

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
