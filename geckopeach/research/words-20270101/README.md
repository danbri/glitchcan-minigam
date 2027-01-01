# Words said wrongly in everyday text (started 1 January 2027, 02:40 UTC)

Branch `wip/geckospeach-words` = `wip/geckospeach-melody-ear-check`. Start: the live engine `snapshots/people-live-23/engine/` of master, persons `womanask2`, `manask2`. Marks: M measured, R read, I inferred, N not tested.
**No person has listened to this.** Sections 1 to 5 were written and pushed before any number of this work.

## 1. Questions
1. How many words in 1,000 of everyday text does the front end (part 2 "Words" of `geckospeach.js`) say with wrong sounds or a wrong main stress?
2. Which kinds of words make most of these faults?
3. How many faults stay after a repair by rules first and a small list second, in new texts?
4. Do speech recognisers write the repaired words rightly more often?

## 2. Older work that I do not do again (R)
- `docs/geckopeach-control-model-20261215.md` part 1b: rules for read, live, lead, wind, tear, close, use and 47 words with two stresses; tested on 30 sentences, never on free text. Its own list of limits: "I read" in the past without a helper, "a tear", bow, row, bass, wound, minute, Polish, does.
- `skills/geckopeach/SKILL.md`, "Weak forms": the table of weak small words is measured. I do not change it.
- `research/realtest` and `spoken.js`: numbers, money, dates, times. I change these only where free text shows a fault.

## 3. Texts
| set | for choosing (A) | for the test (B) | source |
|---|---|---|---|
| `cv` | 1,500 sentences | 1,500 others | Common Voice sentence collector, CC0 |
| `talk` | 200 | 200 | everyday dialogue, messages and letters that I write before I see any fault |
| `news` | 600 | 600 | English Wikinews, CC BY 2.5, dump of July 2023 |
| `story` | 600 | 600 | LibriTTS texts (CC BY 4.0) with the sounds that the readers said |
| `hard` | | about 250 | sentences that I write for the kinds in the task; counted alone, never in the number per 1,000 |

A and B are chosen by a fixed random number. I do not look at the faults of B before the repair is frozen.

## 4. How a fault is counted
- References: misaki 0.7.4 (Apache-2.0), American and British word lists with a part of speech from spaCy; CMUdict with all its forms; in `story` the sounds of the aligned recordings.
- Marks that are only an accent or a small detail are taken away before the comparison: AA/AO, AH/IH/EH without stress, ER against AH R, IY/IH at the end, T/D/DX, Y before UW, HH W, second stress, weak or strong small words.
- If our sounds are equal to the sounds that the reference gives **for this place in the sentence**, the word is right. Each other kind (word, our sounds, sounds of the references) I judge by eye: `right` (also a correct form), `small` (a listener gets the right word, but it is not what a dictionary says), `wrong` (a wrong sound that is heard, a missing or added syllable, the wrong one of two words, or a wrong main stress).
- Main number: `wrong` words in 1,000 words said. A word that is used often counts each time.
- Names: wrong if no person with this name and no speaker says it so; if I do not know, it is `not sure` and is counted apart.
- For B I judge each kind once, old and new forms together in one list without a mark which is which.

## 5. Forecasts and rules
| | forecast (I) |
|---|---|
| faults in 1,000 words before: `cv`, `talk`, `news`, `story` | 7, 5, 20, 7 |
| largest kinds | names and words not in the list (half), one of two words (a quarter), hyphens and short forms (the rest) |
| after the repair | half or less in each set; names in `news` stay the largest |
| sentences whose sounds change | 5 to 8 % |
| recognisers, 60 sentences with repaired words | repaired words right 30 of 100 before, 75 after |

Rules for success: (1) in B at least 40 % fewer faults in `cv`, `talk` and `story` together, and not one set worse; (2) of the changed words in 5,000 sentences at most 2 % change from right to wrong; (3) not more than 100 KB more for the page (with gzip, and also reported without) and the first sound not later than 20 ms; (4) sentences without a changed word: the same samples; older persons: the same samples for all texts; (5) recognisers: repaired words right more often, by at least 2 SE; (6) page-check passes.

## 6. Log
