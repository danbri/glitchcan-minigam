# Independent check of the second round on questions (started 31 December 2026, 20:20 UTC)

Object: branch `wip/geckospeach-ask2`, commit 0ae36577f, [README.md](README.md). Branch of this check: `wip/geckospeach-ask2-check`. Marks: M measured, R read, I inferred, N not tested. Standard errors (SE) in ( ).
I had read the report, the record and its tables of numbers, and the code, before I wrote sections 1 to 5. My texts were written before any sound or number of them.
**No person has judged this. Only the owner's ear decides.**

## Results in short
**Do not publish this page as it is. The repair is good; one number of the woman must change first.** The man can go into the next page as he is.
**Change first:** (1) a weaker lift for the woman only (one look: lowest place -1.5 semitones in place of 0 gives likeness 0.329 in place of 0.365 and keeps about 80 % of the loudness), then a test on NEW texts with the likeness on very short questions alone; (2) in the record and the skill: the sentence about the liking of the opinion programs. Then put it into the next page; it needs no page of its own.

| claim | result |
|---|---|
| A. The table of 249 recordings | **holds** (counted again, readers as groups too) |
| A. `ask` level with the old melody, 0.16 under the reader | **holds** in 63 other recordings: 0.00 (0.01), -0.16 (0.02) |
| A. Half of the loss comes from "any made end" | **holds in part**: it is about a third to a half, and a REAL end of another reader costs the same |
| A. UTMOS22 and DistillMOS like falls | **does not hold**: only against a smooth mean fall. Real fall less real rise: -0.01, +0.01 (0.01). They do not hear the direction |
| A. SCOREQ hears it, "only a trend" | **holds, and is clear**: -0.07 (0.02) |
| B. No repair for question words; E. the text does not say what falls | agrees with the files; not measured again (N) |
| C. Cause: the pitch; readers start near their usual pitch, as loud as other speech | **holds**: loudness with 15 readers that he did not use, pitch with 38 |
| C. None more than 2 dB under the older form | **holds**: 0 of 80 (live 15 of 80) |
| C. Clear change in about 1 of 4 | **holds in part**: 12 of 80 on my texts (15 %), together 23 % |
| C. Ends at most 10 semitones over the usual pitch | **holds** in all my texts |
| C. Three words is the right limit | **holds in part**: "Is it too late?" (man) has the same fault |
| Loudness should help in a real room | **shown with programs**: 2.7 (0.9) and 2.5 (1.2) points fewer wrong words in noise of a fixed loudness |
| D. "or": no safe rule | **holds**; one part is open: "or something", "or two": 78 (10) % go up |
| Older persons and all other texts: the same samples | **holds** |
| Likeness: woman 0.359, over the limit; man under it | **holds**: also 0.359 on my texts; very short questions alone 0.365; in running text 0.32 to 0.34 |
| The page works, all five examples in the right direction | **holds** |
| Clicks | not checked again (N) |

## 1. Questions
- A. Recordings: do the numbers of the table follow from the score files of the author? Do three of them hold in OTHER recordings (LibriTTS `dev.other`, not used in the record): `ask` less the reader, `ask` less `p`, and a false fall against a false rise where the reader went up?
- C. Very short questions: does the repair do what the report says on MY texts: not softer than the older form by more than 2 dB, up at the end, loudness in the range of readers? Is any question WORSE than on the live page (softer, a smaller rise, the end too high)? "The end is at most 10 semitones over the usual pitch": is this true in the code and in the sound?
- C2. Readers of `dev.other`: are short questions as loud as their other speech, do they start near the usual pitch, do they end about 6.5 over it?
- C3. The limit is three words. Is a question of four short words, or a very short one with a question word ("Why?"), soft for the same reason?
- D, E, B: is "no repair" what the numbers say? I read, I do not measure again (N), except the ends of my own texts.
- F. "The gain in loudness should help in a real room": words in noise of a FIXED loudness, other noises than the author's.
- G. Likeness of the woman: is the 0.359 a fact of the voice or of very short sounds? My texts, and a normal mix of texts.
- H. All other texts and 45 older persons: the same samples? Other speeds and pitches, clicks, sounds that are not finite.
- I. The page as a user, and its text against the numbers. Do the examples show the difference in the right direction, in the sound that goes to the loudspeaker?
- J. Does the report agree with the files?

## 2. Texts
`check/data/texts.json`: o one word (14), t two (14), h three (12), f four short words (8), v a name or "please" (4), x strange ones (12), w question words (6), c "or" in all places (6), p plain (6), s statements (10). `check/data/paragraphs.json`: 8 with very short questions inside, quoted, in a row. Noises 3 and 4 of the engine (the author used 5 and 6). "Mine" = o, t, h (40 texts) if I say nothing else.

## 3. Measures (my own code, `check/scripts/`)
- Loudness: K-weighting (ITU-R BS.1770), the mean over the frames of 100 ms within 20 dB of the loudest one. The author: another filter, 50 ms, 25 dB.
- End: WORLD Harvest (`../questions-20261231/check/scripts/pitch.py`); the author: Praat.
- "Clear change": 2.5 dB or more louder, or the end 3 semitones or more higher, as the author says.
- Recordings: the author's WORLD script (it is the same way as before, that is the purpose), my own choice of recordings and my own table of the results with the readers as groups.
- Noise: my own, a car (deep steady noise), rain (steady, more high sounds), a kitchen (short blows over a hum), three real readers who speak (from `dev.other`). The loudness of the noise is fixed against the usual sentence of the person, at 0 and +6 dB. A soft question stays soft. Second count: each sound with the same loudness first, as the author.

## 4. Rules
"Good for a page" (alone or in the next one) if all are true:
1. Mine: at most 2 of 40 more than 2 dB under the older form, for each person; at least 90 % go up.
2. Mine: at most 2 of 40 worse than live: 1.5 dB softer, or the size of the rise under 2 where it was over 2, or an end higher than the highest 5 % of readers where the live one was not.
3. Words, noise of a fixed loudness: not over 2 SE worse than live; same loudness first: not over 2 SE worse.
4. Same samples for everything that must not change, and for the older persons.
5. Likeness 0.35 or less in all three models in a normal mix of texts (all my 92 texts and the 8 paragraphs), each person. For very short questions alone I report; if it is over 0.35 for the woman I say if the live woman or the older form is there too.
6. The page works, says nothing false, and at least 4 of its 5 example questions show the difference in the right direction for the woman (1.5 dB or more louder, or the end 2 or more higher).
A claim of A "holds" if my number has the same sign and is not over 2 SE (of the two together) from his.

## 5. Forecasts (I)
| | forecast |
|---|---|
| A: recount of his table | equal |
| A: `dev.other`: `ask` less reader; `ask` less `p` | -0.15; 0.00 |
| A: where the reader went up, false fall less false rise: UTMOS22, SCOREQ, DistillMOS | +0.03, -0.02, +0.04 |
| C: mine, more than 2 dB under the older form: new / live | woman 1 / 8, man 1 / 8 |
| C: mine, mean gain; clear changes | +1.2 dB; 11 of 40 |
| C: worse than live | 2 of 80; most of them: a smaller rise |
| C: ends over 10 semitones in the pitch points | 2 of 80 (the code permits it if the part before the end is high) |
| C2: readers, loudness | -0.5 dB, 80 % from -4 to +4 |
| C3: four words | 1 of 8 soft; "Why?" and "Who?" soft in both |
| F: fixed loudness, words | woman +3 points better, man +3; same loudness first 0 |
| G: woman, normal mix; very short alone | 0.345; 0.36. Chance that the mix is over 0.35: 40 % |
| H | holds |
| I | works; the page text "In about one in four ... large" right |
| the end of this check: | "put it into the next page": 60 %; "not before the likeness is lower": 25 % |

## 6. Log
- Before any number: three of my texts were in older sets by mistake; two are replaced ("Nervous?", "Thursday?"), "YES?" stays, it is there for the capitals.
- 20:20 UTC, **A, counted again from his score files** (M; `check/scripts/recount.py`, `check/data/recount.txt`): the end of the reader is made again from the tables, not from his file. Every number of his table is the same. With the readers as groups the errors are the same or a little larger (0.17 (0.02) stays). So the table is right.
- 20:40 UTC, **A, other recordings** (M; `check/scripts/inside2.py`, `check/data/recount-dev.txt`; 63 plain questions of 24 readers of `dev.other`):

| | UTMOS22 | SCOREQ | DistillMOS | mean | record |
|---|---|---|---|---|---|
| `p` less `own4` | -0.13 (0.03) | -0.26 (0.04) | -0.08 (0.03) | -0.16 (0.02) | -0.17 (0.02) |
| `ask` less `own4` | -0.14 (0.03) | -0.25 (0.04) | -0.09 (0.03) | -0.16 (0.02) | -0.16 (0.02) |
| `ask` less `p` | -0.01 (0.02) | +0.01 (0.02) | -0.01 (0.02) | 0.00 (0.01) | +0.01 (0.01) |
| `ownrise` less `own4` | -0.05 (0.01) | -0.09 (0.02) | -0.02 (0.01) | -0.05 (0.01) | -0.08 (0.01) |
| **`rise2`** (a real rise of ANOTHER reader) less `own4` | -0.08 (0.02) | -0.14 (0.04) | -0.01 (0.02) | -0.07 (0.02) | not there |
| **`fall2`** (a real fall of another reader) less `own4` | -0.06 (0.01) | -0.17 (0.03) | +0.01 (0.02) | -0.07 (0.01) | not there |

  The three claims about our end hold in other recordings. **But one explanation in the report changes:** it says that half of the loss comes "from any made end". A REAL end of another reader costs the same (-0.07). So our made end is not worse than a real one of another person; what costs is that it is not the end of THIS reading (or the cut itself, I). There is nothing to gain at the end; the rest of the loss is before it.
- 20:25 to 20:40 UTC, **C, 40 very short questions of mine** (M; `check/scripts/ours.py`, `short.py`, `check/data/short.txt`):

| | woman: new / live / older | man: new / live / older |
|---|---|---|
| more than 2 dB under the older form | 0 / 8 | 0 / 7 |
| loudness less the usual sentence, middle | +0.6 / -0.6 / +0.3 | +1.1 / +0.6 / +1.0 |
| the softest tenth | -0.9 / -2.5 / -1.9 | -0.4 / -1.3 / -0.7 |
| go up (Praat) | 38 / 38 / 29 | 39 / 39 / 34 |
| mean gain, dB | +1.0 | +0.8 |
| clear change, by the rule of the author | 6 of 40 | 6 of 40 |
| the same samples as live | 11 of 40 | 16 of 40 |
| worse than live (softer by 1.5, rise lost) | 0 | 0 |
| end over her or his usual pitch, middle and 90 % | 7.2, 9.7 / 4.7, 8.8 | 6.3, 9.4 / 4.5, 8.4 |

  The repair does what it says, and nothing gets worse. Large gains: "Nervous?" +5.0 (woman), +6.3 (man), "Mum?" +5.1, "Us?" +5.4, "Coming?" +5.6 (man), "Your coat?" +3.7 (man).
  - **"About 1 in 4" is high.** On my texts the clear change is 12 of 80 (15 %), on his 29 of 102 (28 %), together 41 of 182 (23 %). About one in three of my texts does not change at all. But the whole question is also higher now: the end is 3 semitones or more higher over the usual pitch in 23 of 80. His rule does not count this, because start and end move together.
  - "The end is at most 10 semitones over": true in all points. In the code it can be more (a high unstressed first word: lowest place over 6, then size 4), I found no such text. 6 (woman) and 7 (man) of 40 now end exactly at this limit; before, 3 and 2 were at it or over it (up to 11.3 and 12.0). So the new form also takes away the highest ends.
  - Still soft: "Hm?" (man, -9 dB; before -16). A word with no vowel; not a fault of this repair.
- 20:20 UTC, **C2, readers of other recordings** (M; `check/scripts/readers.py`): `dev.other`, 33 very short questions of 15 readers: loudness against their other speech +1.2 dB, 80 % from -4.2 to +4.0; start -0.3 semitones from the usual pitch; those that go up end +4.8 over it (80 % from 2.0 to 9.4). `test.other`, 75 of 23 readers: 0.0 dB, start +0.9, end +6.9 (3.1 to 11.4). The report holds. One difference: readers do go low inside (the lowest 30 ms is 3 semitones under the usual pitch), our new form stays over it. Our voice cannot go low without getting soft, so this is a fair way out.
- **C3, the limit of three words** (M): eight questions of four short words are not changed. For the man "Is it too late?" (2.2 dB under the older form, lowest place 8 semitones under his usual pitch) has the same fault. The woman: none of 8. "What?", "Why?", "Who?" are loud enough.
- **H** (M; `check/scripts/older.mjs`): 45 older persons, my own texts, also with other speed, pitch and breath: 90 comparisons, 0 with other samples. All my other texts (four words and more, question words, "or", statements, names): the same samples as live. In paragraphs only the melody of the short question changes, also in quotation marks and two or three in a row. 336 odd sounds of the new persons ("Ssh?", "Anthropomorphization?", "3?"): all finite. At other speeds and pitches the short questions are 0 to 8.6 dB louder, never more than 0.5 dB softer (`check/data/speeds.txt`).
- 20:31 UTC, **I, the page as a user** (M; Chromium, 390 pixels; `check/scripts/user.mjs`, `tape.py`; the page folder built again with `page.sh`: equal to his): every example with every person, own text, quotation marks, empty text, only marks, keyboard, Escape, dials, change of person: all right. What goes to the loudspeaker, woman new less live: "Ready?" +4.5 dB, "Water?" +4.1, "Yes?" +4.7, "On foot?" +1.0 dB and the end +7.1 semitones, "... Honestly?" +6.1, statement 0.0. **All five examples show the difference in the right direction.**
- **D, "or"** (M, from his file, counted again): 28 of 47 is right. The report says "no safe rule". One part of his own table is not named: **"or something", "or two", "or other", "or more": 14 of 18 (78 (10) %) go up in the other recordings**, first look 9 of 17; together 23 of 35 = 66 (8) %. It is the best of eight parts, chosen after the numbers, so it is not a rule yet. But it is the one that a person would also call "no choice". For the next round, on new recordings.
- **J** (M): words in noise, words in clear sound, question marks, opinion programs, likeness: every number of the report is in its file.
- 20:55 UTC, **A, do UTMOS22 and DistillMOS like falling questions?** (M; `check/data/recount-more.txt`; 197 recordings of 68 readers: `dev.other` and, with the two new arms, `test.clean` and `test.other`, 111 of them also in his test; here the 159 where the reader goes up)

| | UTMOS22 | SCOREQ | DistillMOS |
|---|---|---|---|
| his control: `ownfall` (the MEAN fall of statements) less `ownrise` (our drawn rise) | +0.026 (0.010) | -0.037 (0.015) | +0.031 (0.010) |
| **a real fall less a real rise, both of other readers** | -0.007 (0.011) | **-0.070 (0.019)** | +0.011 (0.010) |
| a real fall less the reader's own end (a rise) | -0.072 (0.010) | -0.195 (0.018) | -0.008 (0.011) |

  **His numbers hold (his sign and size come back), but his conclusion does not hold.** His two ends differ in two things: up or down, and a smooth mean against a drawn single form. If both ends are real, UTMOS22 and DistillMOS have no liking for the fall. They hardly hear the direction at all; they like the smooth mean curve a little. SCOREQ hears it clearly (3.7 SE; in his test only 1.6). The advice "do not use UTMOS22 or DistillMOS to choose the end of a question" stays right, for another reason: they are deaf for it, not biased.
- 21:18 UTC, **F, words in noise** (M; `check/scripts/hear.py`, `heard.py`, `check/data/heard.txt`; the 42 very short texts that change for at least one person, 79 words, four recognisers; wrong words in points, new less live, less is better):

| | woman | man |
|---|---|---|
| **noise of a fixed loudness, 0 and +6 dB** | **-2.7 (0.9)** | **-2.5 (1.2)** |
| car / rain / kitchen / three readers | +0.2, -4.6, -2.5, -4.0 | 0.0, -4.4, -0.3, -5.2 |
| each sound with the same loudness first, 0 dB | -2.5 (1.0) | +0.7 (0.8) |
| clear | +1.3 (1.4) | -0.6 (1.1) |

  "The gain in loudness should help in a real room" was only inferred in the report. In noise of a fixed loudness it is now measured with programs: a small help, 2 to 3 of 100 words. And the repair costs no words.
- 21:00 to 21:21 UTC, **G, likeness** (M; `check/scripts/like.py`, `check/data/like.txt`; my texts, noises 3 and 4 together; nearest of the ten readers; the middle one of the three models, the others are under 0.31):

| texts | woman new | live | older | new less live |
|---|---|---|---|---|
| all 100, 44 of them very short questions | **0.359** (79 % of the random choices over 0.35) | 0.334 | 0.346 | +0.024 (0.005) |
| very short questions alone | **0.365** | 0.313 | 0.338 | +0.047 (0.010) |
| the other 56 | 0.347 | 0.342 | 0.345 | +0.005 (0.003) |
| statements and longer questions (28) | 0.335 | 0.335 | 0.336 | 0 |
| paragraphs with a very short question (8) | 0.318 | 0.324 | 0.304 | -0.006 (0.004) |

  **The report is right, also on other texts and other noises: 0.359.** It comes from the lift (5 SE) and not from chance. In running text the woman keeps the limit; a page that offers "Ready?", "Water?", "Yes?" is exactly the case where she does not. The man: 0.22, 0.30, 0.18, met.
  - **A weaker lift for the woman, one look** (M; not in my plan; the same texts, so it is a pointer and not a test): lowest place not under -1.5 semitones in place of 0. Very short questions: likeness **0.329** (new 0.365, less by 0.035 (0.007)); mean gain +0.8 dB (new +1.2); 1 of 44 more than 2 dB under the older form (new 0, live 9). Page examples: "Ready?" +3.6 dB, "Water?" +3.2, "Yes?" +3.9, "Honestly?" +2.3, "On foot?" end +4.2 semitones. So about 80 % of the gain stays.
- **My rules:** 1, 2, 3, 4, 6 met by both persons. **5 met by the man, not by the woman.** So by my rules: not on a page as it is.
- **My forecasts.** Right: the recount, `dev.other`, the gain in dB, the page, the same samples, words better in a fixed noise, 1 of 8 four-word questions soft. Wrong: clear changes (I said 11 of 40, it is 6), readers' loudness (+1.2, not -0.5), questions that get worse (2, it is 0), likeness in my mix (0.345, it is 0.359), "What?" and "Why?" are not soft; his judges "like falls" only against a mean curve: I did not expect that before I read his arms again.
- **My faults:** my scratch folder had about 290 MB for some minutes (limit 200). The first count of words was too slow; I stopped it after 4 texts and used a shorter window. `rise2`, `fall2` and the weaker lift were not in my first plan; I wrote the two arms before I had any score.
**N:** iPhone, Safari, the ear of a person, clicks (the report: no change), B and E with other readers, his count of question marks by Whisper.
