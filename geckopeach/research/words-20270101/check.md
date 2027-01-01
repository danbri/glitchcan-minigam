# Check of the repaired words (1 January 2027)

An independent check of [README.md](README.md). Checked state: branch `wip/geckospeach-words`, ee1c82e8d.
M measured, R read, I inferred, N not tested. I read the rules before I judged, so I was not blind. No person has judged this.

## Results in short

**Do not publish yet.** The large gain is real. But the rules for words with two sounds break some very common phrases
that were right before. The repair is small (rules only). Everything else on the page works.

| wrong words in 1,000, my texts, my count (M) | before | now | difference (SE) |
|---|---|---|---|
| short everyday sentences (Tatoeba, 3,000 sentences, 23,798 words) | 3.3 (78) | 0.8 (19) | -2.5 (0.4) |
| news (250 pieces, 4,846 words) | 12.4 (60) | 1.2 (6) | -11.1 (1.7) |
| old books (250 pieces, 3,998 words) | 11.0 (44) | 1.8 (7) | -9.3 (1.7) |
| 156 hard sentences that I wrote (1,406 words) | about 46 (65) | about 15 (21) | |

- **New faults (M).** In 201,607 everyday sentences (Tatoeba, 1.57 million words) 7,686 places changed their sounds.
  I read the changed words with two sounds. About 160 of them went from right to wrong: about 2 % of the changes,
  about 1 in 10,000 words. That is few in all, but they are in the most common phrases.
  In the small everyday set it was 5 of 141 changes (3.5 %), over the limit of 2 %.
- **42 test sentences for these phrases** are in `check/must-pass.txt`: the old form has 40 right, the new form 3.
  They are chosen for the fault, so this is no rate. They are a test for the repair.

## New faults: right before, wrong now (M)

"In 201,607" = how many sentences I found there.

| what it says now | in 201,607 | cause in `engine/words.js` |
|---|---|---|
| "where Tom **lives**", "Tom **lives** close by", "Mary **lives** two doors down" (as in "nine lives") | 34 | `lives` is a noun if no known verb sign is near |
| "I have to **read** this", "they had to **read**", "If you have time, **read** this" = "red" | 17 | "have" two words before; each phrase that starts with a small "read" |
| "Have you ever **read** this book?" = "reed" | 9 | "ever" and "not" are passed over when it looks for "have" |
| "from hand to **mouth**" (as in "to mouth a word") | 22 | after "to" it is always a verb |
| "that **house** is", "which **house**", "house to **house**" = "houz"; "exposed to **abuse**" | 20 | same rule; "that" and "which" before the word |
| "As the demand **increases**", "the number **decreases**" with the stress of the noun | 16 | noun is the default |
| "a wheat **import** ban", "**import** restrictions" with the stress of the verb | 6 | verb is the default before a noun |
| "to take a **close** look", "a **close** friendship" = "cloze"; "We **close** at noon" = "closs" | 7 | "to" up to five words before; "at" after |
| "make a **bow**", "Bow your head", "Take a bow" (as in "bow and arrow") | 4 | default |
| "**Which subject** do you like", "the police **suspect** that", "give **presents** to" | 8 | "which" before; noun default; "to" after |
| "Where does **wind** come from", "**Let's wind up**", "**Let's use**" | about 7 | "does" and "let's" |
| "Classes **resume** on Monday", "Let's **resume**" = "résumé" | 2 | noun default |
| "a **tear** in her eye", "the nurse **wound** my leg" | 3 | "in" after; default |
| "The match is **live** on television" = "liv"; "Where does the band **live**?" = "lyve" | 1 | "on", "at", "in" after; the list with "band", "match" |
| "last **minute** changes" = "my-newt"; "more **content**" with the stress of "contented" | 0 | list of nouns after; "more" before |
| "The knife **used** to cut the bread" = "yoost" | 0 | "used to" always |
| "JUST DO **IT**", "THAT'S **IT**" = "I T" | 0 | IT is in the list of short forms |
| "Muffet", "Livy" | 0 | the small network |

Also (M, from my probe sentences): "fig." at the end of a sentence becomes "figure"; "Inc." and "Mon." at the end of a
sentence take the full stop away, so two sentences join; "Thanks XX" says "twenty".

Wrong in both forms: "The shops close early", "close of business", "Adele live at Wembley", "no. 12" in small letters, "invalid ticket",
"of great use to you", "I read the book in my second year", Loughborough, Framlingham, fajitas, VAT, RAF and SAT as words, GED as "ged".

## Each claim

1. **Faults 11.1 to 1.2 in 1,000: holds in part.** The size of the gain holds in my texts (M, table above). Two limits:
   - The method sees a word only if our sounds differ from misaki and also from CMUdict. A fault that both lists also have is not
     counted ("shops close early"). So 1.2 is a lower limit (I).
   - "8 to 9 before in everyday text" depends on the text. In short everyday sentences I count 3.3 before, and the other
     assistant's own dialogue also has 3.3. Common Voice has many names.
2. **Speech recognisers 66 % to 85 %, names 15 % to 61 %, other words 98 %: holds.** I made the table again from the raw answers:
   the same numbers (M). The sentences were chosen because the new form changes them, so this does not show the new faults (R).
   I made no recogniser test of my own (N).
3. **No right word is now wrong: does not hold.** See above.
   - 4,002 of 4,997 the same: holds; I counted the same number (M).
   - In those 4,997 sentences I also see no new fault in the two-sound words (M). The set does not contain the phrases above,
     because Common Voice and news rarely say "have you ever read" or "where Tom lives" (I).
   - 1.1 % right to wrong in the fresh set: about 2 % in mine.
   - Older persons, 90 comparisons: the same samples, holds (M). 60 of my own unchanged texts as sound: the same samples (M).
4. **What was made: holds.** `geckospeach.js` is the same file apart from version names, and only the two new persons use the new words (M).
   The 13 minutes of processor time: not shown.
5. **Weight and first sound: holds.** 96 KB more as sent if only text is packed, 138 KB without packing (M). First sound in Chromium
   131 to 153 ms, the page before 126 to 156 ms (M, two runs). The limit of 100 KB holds only if the server packs the text files.
6. **(a) Message: holds** (M, Chromium). I blocked, broke, cut and held back `page.js`, `words.js`, `geckospeach.js` and the three word files.
   Each fault gives a message, with two exceptions that are small:
   - `words-more.txt` with wrong content gives no message; the voice speaks without the list.
   - `words.js` that never comes: "Loading." stays.
   After a fault of the net the next press works, except for `page.js` (load the page again, as the message says).
   **(b) The soft question: left, as it says.** "Is it too late?" has the same samples as before (M). The trial numbers: not checked.
7. **Page folder: holds.** `page.sh` makes the same folder again, bit for bit. `page-check.mjs` passes. All 12 examples
   (6 texts, 2 persons) speak to the end, no errors (M).
8. **What is still wrong: holds in part.** The list does not name the common phrases above. It says "in some sentences".
   6 of 10 right for words in no list: not checked.

## Text that makes an error or takes long (M)

No error in 33 hard inputs (empty, only signs, other scripts, control signs, long links, "constructor", 3,000 invented words).
5,200 sentences take 0.7 s, before 0.35 s. Slowest: 20,000 hyphens 450 ms (before: 0), one word of 4,000 letters 270 ms,
3,000 unknown words 1,050 ms. Nobody hears this in normal text. No change is necessary.

## The page text against the numbers

- "A text whose words were right before gives exactly the same sound": **not true now** ("I have to read this"). It can stay if the
  repair makes `must-pass.txt` right; else write "almost always".
- "our voices said 8 to 9 words in 1,000 wrong in everyday text": write "3 to 9".
- "about 1 wrong word in 1,000, about 2 in news", "about 1,400 words", "about 700 more", "about 100 kilobytes": agree with the numbers.
- The link to the record goes to the wip branch. Change it when the work goes to master.

## What must change first

1. Where the signs near the word are not clear, keep the **old** sound. Most new faults come from a new default (`lives`, `increases`,
   `resume`, `bow`, `wound`, `import`).
2. `read`: "have/has/had to read" and a phrase that starts with "read" are "reed"; pass over "ever" and "not" and still find "have".
3. After "to": "hand to mouth", "house to house", "due to / exposed to abuse" are nouns. After "that" and "which": "house", "subject", "present" are nouns.
4. `close` before look, eye, friend, examination, analysis is the adjective; "close at" with a time is the verb.
5. `minute`, `content`, `tear`, `live`, `used`, `let's`: as in the table. IT in capitals after DO, STOP, WANT, THAT'S is the word.
6. "fig.", "Inc.", "Mon." at the end of a sentence keep the full stop.
7. Run `node check/must.mjs <page folder>` (all 42 right), make `data/changed-5000.txt` again, and count right-to-wrong words on everyday sentences
   that nobody has used (not Tatoeba). Limit: 1 %.
8. Correct the two sentences of the page text.

## Files

`check/own150.txt` and `check/probes.txt` (my sentences), `check/must-pass.txt` and `check/must.mjs` (test for the repair),
`check/hard.mjs` (hard inputs), `check/page-more.mjs` (page faults), `check/count.py` (my count).
`count.py` reads my scratch folder and does not run without it; the JavaScript files run.
Free texts: Tatoeba (CC BY 2.0), Common Pile news (CC BY), Project Gutenberg and Ubuntu IRC (public domain). They are not in the repository.
