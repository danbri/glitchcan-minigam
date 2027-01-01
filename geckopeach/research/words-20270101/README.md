# Words said wrongly in everyday text (started 1 January 2027, 02:40 UTC)

Branch `wip/geckospeach-words` = `wip/geckospeach-melody-ear-check`. Start: the live engine `snapshots/people-live-23/engine/` of master, persons `womanask2`, `manask2`. Marks: M measured, R read, I inferred, N not tested.
**No person has listened to this.** Sections 1 to 5 were written and pushed before any number of this work.

## Results in short (written at the end)
**No person has judged this. The faults were judged by one computer reader, who knew which form was new.** All numbers M, if not marked.
- **Before:** the newest voices said 11.1 words in 1,000 wrong (393 of 35,563 words, 2,890 new sentences). **Now: 1.2 (43).** Difference -9.8 (SE 0.5). Sentences with a wrong word: 11.9 % before, 1.5 % now.

| wrong words in 1,000 | before | now |
|---|---|---|
| everyday sentences (Common Voice, 1,500) | 9.0 | 0.7 |
| dialogue that I wrote (190) | 3.3 (5 words) | 0.0 |
| news (600) | 15.8 | 2.1 |
| stories (600) | 8.6 | 0.9 |
| without news | 8.5 | 0.7 |
| all, small faults counted too | 14.6 | 3.3 |

- **Speech recognisers** (60 sentences with a changed word, woman and man, three recognisers): they write the changed words right in 85 % of the answers, before 66 % (+19.5, SE 4.7). Changed names: 61 %, before 15 %. All other words: 98 % both times.
- **Nothing else moves:** 4,002 of 4,997 sentences have exactly the same words, sounds and marks; 60 of them as sound: the same samples. 45 older persons, 90 comparisons: the same samples.
- **From right to wrong:** in a fresh set (1,400 sentences) 4 of 364 changed places (1.1 %; limit 2 %). All four are now repaired.
- **Cost:** the page sends about 96 KB more (GitHub Pages packs text, not the `.bin` file); without packing it is 138 KB more, which is over 100 KB. First sound in Chromium 129 to 176 ms, before 135 to 177 ms.
- **Repair:** rules for words with two sounds, hyphens, endings, British spelling, short forms, times, links; a list of 1,395 words (697 mine, 698 misaki); a letter-to-sound network of 67 KB (about 13 minutes of processor time).
- **Page fault (a) repaired:** if `page.js` does not load, the page says so at once. A press before the page is ready also gives a message. If another module does not load, the message "The voice cannot start now" was already there in people-live-23 and still comes.
- **Page fault (b) left:** "Is it too late?" of the man is still 2.2 dB softer than in the older form. See section 8.
- **Still wrong:** about 1 word in 1,000, in news 2: section 9.
- **Page folder:** `bash scripts/page.sh <empty folder>`. page-check passes. Not published.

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

Times UTC, 1 January 2027 if not marked.
- Front end of people-live-23 measured on set A; kinds of difference read one by one. The largest groups: words not in the list, said letter by letter; one of two words; stress of CMUdict's first form ("emails", "updates", "sometimes", "records").
- Repair in this order: rules for the text, two-form words, endings, beginnings, British spelling, joined words; then the lists; last the network.
- Repair frozen, set B counted one time. After this I repaired what B showed (latter 3, unity, wound 2, retort, USD, "11am", "houses"). So about 34 of the 43 remain (1.0 in 1,000), but this is no independent number.
- Set C (1,400 fresh sentences): changed words only. Wrong in it: used, proceeds, wound upward, jabbering. Repaired after the count.
- The recogniser test used the engine before the last small repairs (10 p.m., dengue, faux pas, jabbering, sellotape).

### Parts of the repair, on words that are not in the list (right, new / old)
| ending added | beginning added | British spelling | two words joined | only from the letters |
|---|---|---|---|---|
| 0.84 / 0.19 | 0.77 / 0.01 | 0.72 / 0.02 | 0.64 / 0.22 | 0.60 / 0.18 |

Words with two forms, against misaki with its parts of speech, in one million words: 1,214 different before, 518 now. Many of the 518 are right in our voice (I, read by eye).

### Recognisers
| | before | after | difference (SE) | answers |
|---|---|---|---|---|
| repaired words | 66 % | 85 % | +19.5 (4.7) | 390 |
| whisper small.en | 68 % | 80 % | +11.5 (5.2) | 130 |
| parakeet 0.6b v2 | 68 % | 92 % | +23.1 (5.0) | 130 |
| zipformer gigaspeech | 61 % | 85 % | +23.8 (5.5) | 130 |
| woman / man | 65 / 67 % | 85 / 86 % | +19.5 / +19.5 | 195 each |
| repaired names | 15 % | 61 % | +46.3 (10.0) | 54 |
| other words of 4 letters or more | 98 % | 98 % | +0.5 (0.3) | 2,142 |

Each word: `data/heard.md`. About half of the words were written right before too: a recogniser with a language model guesses a word from the sentence ("records", "houses", "lives", "use"). So this test shows the gain too small for two-form words. Worse after the repair: jabbering (my fault, repaired), sellotape (repaired), binned (the new sounds are right; a rare word).

### Time
Building the word part 0.6 ms; one sentence 0.1 to 5 ms (before 0.1 to 0.5 ms).

## 7. Forecasts and rules, looked at again
- Forecast before: 7, 5, 20, 7; found 9.0, 3.3, 15.8, 8.6. "Half or less after": right, better than I thought. Changed sentences 5 to 8 %: wrong, it is 20 % in 5,000 sentences (995), because many changes are small faults or the more usual stress. Recognisers 30 -> 75 of 100: found 66 -> 85; they guess more than I thought.
- Rule 1 met (92 % fewer, no set worse). Rule 2 met (1.1 %). Rule 3 met as the page is sent (96 KB), **not met without packing (138 KB)**. Rule 4 met. Rule 5 met. Rule 6 met.
- **Weak points:** I knew old from new when I judged, against my plan in section 4. The same reader made the repair and the count. A name I do not know is "not sure" and is not in the number. 10 dialogue sentences fell out as doubles of set A.

## 8. The question of four short words
Trial (`scripts/four-words.py`, 20 questions of four short words, level against the older form): today 1 of 20 is more than 2 dB softer in the man ("Is it too late?" -2.2) and 1 of 20 in the woman ("Does he know her?" -2.1). With the repair for one to three words also on four words: none, and "Is it too late?" is at -0.3 dB.
**Left as it is**, because the rule of the task is not met: (1) the change would also give new samples to other questions of four words that are not soft today (about half of the 20); (2) the woman is already over the likeness limit in very short questions (0.37, limit 0.35), and this repair is the thing that raised it there; (3) words in noise (five recognisers, four noises) and the likeness with three models are N for this form. For the man alone it looks good; that is a small separate test.

## 9. What is still wrong
- **Rare names**, mostly in news: Bagram, Balochistan, Majeed, Satish, Roethlisberger, Gambhir, Ondrej, Alyosha, Iquique. Names with few English rules get only 6 of 10 right.
- **Words with two sounds in some sentences:** "close", "use" after a longer phrase, "bow", "invalid"; "read" with no sign of the time is said as the present. The front end sees only the words near it.
- **Rare words:** indecipherable, curtsied, withholds, cheongsam.
- "Lt." at the end of a sentence; abbreviations that look like a word (CID).
- **Small faults** (a weak vowel, a second stress): about 2 more in 1,000 words.
- N: the ear of a person, Safari, an iPhone, other kinds of text (chat with many errors, poems, lists, source code).

## 10. Sources
CMUdict (BSD-like, Carnegie Mellon University; in the engine already). misaki 0.7.4 word lists (Apache-2.0, hexgrad): 698 words in `engine/data/words-more.txt`. Common Voice sentences (CC0). Wikinews (CC BY 2.5) and LibriTTS texts (CC BY 4.0): for the count only; short pieces stand in `data/`. The network learned from CMUdict and the misaki lists.
