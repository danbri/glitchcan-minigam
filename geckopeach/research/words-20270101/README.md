# Words said wrongly in everyday text (started 1 January 2027, 02:40 UTC)

Branch of the first round: `wip/geckospeach-words` = `wip/geckospeach-melody-ear-check`; of the second round: `wip/geckospeach-words2`. Start: the live engine `snapshots/people-live-23/engine/` of master, persons `womanask2`, `manask2`. Marks: M measured, R read, I inferred, N not tested.
**No person has listened to this.** Sections 1 to 5 were written and pushed before any number of this work.

## Results in short (after the second round)
**No person has judged this. The faults were judged by one computer reader, who knew which form was new.** All numbers M, if not marked.

The first round repaired much, but it broke common phrases that were right before ("where Tom lives", "I have to read this"). An independent check found this ([check.md](check.md)). The second round repairs it.

| | voice of people-live-23 | first round | second round |
|---|---|---|---|
| sentences of the check that must be right, of 42 | 40 | 3 | **42** |
| 162 words with two sounds, labels of people (about 90 places each; used for choosing) | 67 % | 81 % | **90 %** |
| the same words, other places, looked at once (1,614) | 66 % | 81 % | **89 %** |
| wrong words in 1,000, set B of the first round (35,563 words) | 11.1 | 1.2 when frozen; about 1.0 as published | about 0.9 |

- **From right to wrong, in texts that I had not looked at** (the check had counted in all of Tatoeba; the other texts are new for all):

| text, looked at once | words | changed places | right before, wrong now | share |
|---|---|---|---|---|
| first look: talks and letters (MultiNLI) | 98,203 | 644 | 18 | **2.8 %: limit of 1 % not met** |
| second look, after repairs: chat and orders (Topical-Chat, Taskmaster-1) | 329,805 | 4,523 | about 45 | **1.0 %: at the limit** |
| other half of Tatoeba, after more repairs | 786,386 | 4,144 | about 25 | **0.6 %** |

  The second look has a margin of about 0.3 points (2 SE), so it does not prove that the share is under 1 %. 18 of its 45 were one word, "havent" without an apostrophe; this is repaired. In words with two sounds alone the share is higher: 19 of 564 (3.4 %) in the chat, 21 of 1,173 (1.8 %) in Tatoeba.
- **From wrong to right:** in 200 changed places of the chat, chosen by chance, about 150 went from wrong to right, 30 are small or neutral changes, 20 are wrong in both forms (names, typing faults), and at most 1 went from right to wrong.
- **Nothing else moves:** 4,000 of 4,997 sentences have exactly the same words, sounds and marks; 60 of them as sound: the same samples. 45 older persons, 90 comparisons: the same samples.
- **Cost:** the page sends 5.2 KB more than in the first round (limit 5 KB; 101 KB more than people-live-23). Without packing it is 13 KB more than in the first round. First sound in Chromium 132 to 157 ms. A text of 6,000 words: 19 ms.
- **Repair:** one function for "verb or noun" that looks for signs near the word, and special rules for 28 words; 44 more list words. Section 11.
- **Still wrong:** about 1 word in 1,000, in news 2: sections 9 and 11.
- **Page folder:** `bash scripts/page.sh <empty folder>`. page-check passes. Not published.

- **After the second check** ([check2.md](check2.md)): its repair `check/second-repair.diff` is applied (bow, "does he use", "is it used to", "in a row because", "just read", "close one"), and US is the country except after words such as TO, HELP, CONTACT. Tests: 42 of 42, 171 of 180, probes 17 of 31 (before 2). Page files have the version `20270101words3`.

## Results of the first round (kept as written)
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

- **Speech recognisers** (60 sentences of the fresh set C with a changed word, woman and man, three recognisers): they write the changed words right in 85 % of the answers, before 66 % (+19.5, SE 4.7). Changed names: 61 %, before 15 %. All other words: 98 % both times.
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
| `talk` | 197 | 190 | everyday dialogue, messages and letters that I write before I see any fault |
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
- **Weak points:** I knew old from new when I judged, against my plan in section 4. The same reader made the repair and the count. A name I do not know is "not sure" and is not in the number.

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
Second round: Wikipedia Homograph Data (Google, Apache-2.0), for choosing and the count. Tatoeba (CC BY 2.0), Common Voice (CC0), Wikinews (CC BY 2.5): choosing. MultiNLI, parts from the Open American National Corpus (free use): one look, then repair. Topical-Chat (Amazon, CDLA-Sharing-1.0) and Taskmaster-1 (Google, CC BY 4.0): one look only; nothing of them is in the engine or in this folder. www.anc.org and the SODA dialogues could not be loaded.
First round:
CMUdict (BSD-like, Carnegie Mellon University; in the engine already). misaki 0.7.4 word lists (Apache-2.0, hexgrad): 698 words in `engine/data/words-more.txt`. Common Voice sentences (CC0). Wikinews (CC BY 2.5) and LibriTTS texts (CC BY 4.0): for the count only; short pieces stand in `data/`. The network learned from CMUdict and the misaki lists.

## 11. Second round (1 January 2027)
Scripts: `scripts/gold.py` (two-sound words against the labels of people), `check/must.mjs`, `scripts/changed.py`. All M, if not marked.

### What was done
- **The general rule (`kindOf` in `engine/words.js`).** It looks for a sign in this order: single words; "to"; "who, which, that"; the word before (adjective, small word, helper, person); the word after (an object). With no sign it takes the noun, or the verb for 25 words where counts show that the verb is more usual (`VERB_MOSTLY`: use, increase, suspect, refuse, combine and others).
- **The special words** (`TWO`: read, live, lives, close, used, bow, tear, wound, minute and others) have short rules of the same kind. Where nothing is clear, most give the old sound. Exceptions, from counts: "I read the book" and "I read it" are the past now; "bow", "upset" and "resume" have the form that is more usual in free text.
- **The points of check.md:** 1 to 6 are repaired. "fig.", "Inc.", "Mon." at the end of a sentence keep the full stop. "JUST DO IT" is the word. A first-round fault that the check did not see: "The St. Louis ..." became "Street"; repaired.
- **Wrong in both forms, now right:** "The shops close early", "close of business", "Adele live at Wembley", "no. 12", "invalid ticket", "of great use to you", "I read the book in my second year", Loughborough, fajitas, VAT, RAF, SAT, GED, Framlingham.
- **Also:** words without an apostrophe (havent, doesnt, wouldve), WWI and WWII, shh, hmph and other calls, podcast, buffet, celtic, moped.
- **Not one of these rules names a sentence of the 42.** But I saw the 42 sentences while I made the rules, so "42 of 42" shows only that these faults are gone.

### How the rules were chosen and tested
1. Chosen on: Wikipedia Homograph Data, train part (14,482 places); half A of Tatoeba (100,803 sentences, fixed chance number 20270102); the rest of Common Voice and of Wikinews. In the last three, spaCy tells verb from noun.
2. First look at new texts: MultiNLI. 18 of 644 from right to wrong: graduates, use, "increase them", "St. Louis", "tears apart", read, bologna. **Over the limit.** Repaired.
3. Second look: Topical-Chat and Taskmaster-1, 20,000 messages, fixed chance number 20270103. About 45 of 4,523: havent 18, read 9, use 7, "IT" in capitals for the word "it" or the film 6, podcasts 2, three others. Most repaired after the look; the numbers above are from before this repair.
4. The other half of Tatoeba: two-sound words read one by one; of the other 2,971 places I read the list of words. Right before, wrong now: "read" 3, "increases" with the stress of the noun for the verb or the other way round 3, graduate school 2, "alternates" 2, and 11 single ones ("the ship wound in and out", "separate good apples from bad", "a big upset", "makes it perfect", "I'd rather live in"); about 4 others. Five of these kinds are repaired after the look.
5. Eval part of the homograph data: one time, before the last three small changes.

The check had used Tatoeba for its count, but not for a repair. Its examples stand in check.md, and some of them come from half B.

### Words with two sounds: the 20 with the most faults
Places where our form is not the one that the tags ask for, of 10,183 places (half A of Tatoeba, Common Voice, Wikinews). All two-sound words: 1,500 in people-live-23, 426 after the first round, **262 now**.

| word | old | first | now | | word | old | first | now |
|---|---|---|---|---|---|---|---|---|
| tears | 159 | 1 | 0 | | delegates | 23 | 0 | 0 |
| use | 148 | 23 | 14 | | discount | 22 | 0 | 0 |
| read | 126 | 111 | 98 | | abstract | 20 | 0 | 0 |
| lives | 120 | 26 | 7 | | imports | 18 | 4 | 1 |
| excuse | 111 | 1 | 1 | | content | 16 | 16 | 16 |
| uses | 75 | 8 | 2 | | estimate | 15 | 3 | 0 |
| records | 64 | 2 | 2 | | graduates | 15 | 1 | 0 |
| live | 48 | 26 | 20 | | increases | 13 | 11 | 3 |
| separate | 46 | 0 | 0 | | house | 4 | 18 | 1 |
| close | 25 | 17 | 9 | | mouth | 0 | 13 | 0 |

Most of the 262 are faults of the tags ("Have you read your horoscope?" has the tag of the present; "to my heart's content" has the tag of a noun). By eye about 15 to 20 of the 262 are real faults (I).

### Sets B and C of the first round
Against the first-round engine only 13 places of B and 2 of C differ. B: 9 are better (St George's, "condemned it live", "rejected as invalid", "a close watch", "steroid use", "a blessed raid", "recoils", "a bow", "the upset of"), 2 are neutral, 2 are worse: "The Monkey wound many coils about his body" and "that last story we read together". C: both better. So not more wrong words than before this round. Of the 43 wrong words of the first count 32 stay, nearly all rare names.

### What stays wrong
- "I read" with no sign of the time can be wrong in both directions. So can "a bow", "wound", "upset", "live" after a name.
- Words with the same letters that the rules do not know: axes, sow, ravel, consummate, nestle, "document" as a verb (1 to 60 % right in the homograph data; rare in free text). "perfume", "intrigue", "conjugate" have another stress there than in our list; often only an accent (I).
- Verbs and nouns that the rules mix: "data items increase and decrease", "Good luck alternates with", "your heart rate increases".
- The film "IT", "Use" after a semicolon, "suspect's" with the stress of the verb.
- Names: the letter network is right in 6 of 10.

### Page
Text corrected: "3 to 9 in 1,000" before; "almost always" the same sound; how many right words we broke. Two messages added: `words-more.txt` with wrong content now gives the message "The voice cannot start now"; if `page.js` or `words.js` does not come in 20 seconds, the page says "Loading takes long". The link to the record goes to this branch: **change it when the work goes to master** (`scripts/page.py`).
