# Second check of the repaired words (1 January 2027)

An independent check of the second round ([README.md](README.md), section 11). Checked state: branch `wip/geckospeach-words2`, 6c1da50cf.
M measured, R read, I inferred, N not tested. One computer reader judged the faults and knew which form was new. No person has listened.

## Results in short

**Publish as a trial page: yes.** The gain is large and real. In my new texts about 1 in 100 changed words went from right to wrong, as the
report says. I recommend one short repair of the rules first (`check/second-repair.diff`, tried) and the link to the record must change. A third round is not necessary.

| (M) | people-live-23 | first round | now |
|---|---|---|---|
| 179 new everyday sentences that I wrote before I read the rules, 180 places | 142 right | 164 | **171** |
| `check/must.mjs`, 42 sentences | 40 | 3 | **42** |
| 31 probes that I made from the rules to find faults (no rate) | 26 | 11 | **2** |

In my 180 places 31 went from wrong to right and 2 from right to wrong ("that paper tears really easily", "the price increases every time I look").

**Right to wrong in texts that no round used (M):**

| text | words | changed places | right before, wrong now | share |
|---|---|---|---|---|
| people tell about their life, and short stories for children | 302,161 | 2,383 | 35 | 1.5 % |
| questions that people typed for an assistant | 123,792 | 2,741 | 22 | 0.8 % |
| all | 425,953 | 5,124 | 57 | **1.1 % (SE 0.15)** |

- Without typing errors and calls ("accross", "realy", "uhoh", "ughh") it is 42: 0.8 %. So the limit of 1 % is **just about met, not clearly met**.
- In two-sound words alone: 30 of 553, **5.4 %** (the report: 3.4 % and 1.8 %). 9 of 313 in life and stories, 21 of 240 in the questions.
- 57 in 426,000 words is 1 word in 7,500.
- **Wrong to right:** in 150 changed places taken by chance about 100 became right, 27 are small or neutral ("sometimes"), 19 are wrong in both forms, 4 became wrong.
- **All two-sound words, taken by chance:** 330 places, 12 wrong (3.6 %): 2 in life and stories, 10 in the questions.

## Faults that the report does not name

All M. "Found" = how often in 383,000 texts (4.8 million words) that I searched for it.

| what it says now | cause in `engine/words.js` | found |
|---|---|---|
| **"a red bow", "a box with a bow on it", "a pretty bow"** as in "to bow". The first round had it right; people-live-23 had it wrong. In my life texts the first round had 9 of 9, now 2 of 9 | the default of `bow` was turned | about 30 |
| **"How is it used to train ...", "Is it used to clean floors?"** as in "I used to" | only "is" directly before "used" counts | 7 |
| **"Does he use drugs?", "Does it use batteries?"** = "yoos"; "How does it produce heat", "Did he object?" with the stress of the noun (these were wrong before too) | in `kindOf` the line for "he, she, it" stands before the line for questions | 0 with "use", 8 others |
| **"three days in a row because", "six days in a row with no break"** = a quarrel | "a row" before "with, because, over, about" | 0 |
| "Just read your message", "Already read it", "Ever read any Dickens?" = "reed" | a start of a phrase wins over "just" and "already" | 0 |
| "Close one eye", "Close up the shop" as in "near" | only "the, your, it" count as an object | 0 |
| "a brush that she used to comb her hair", "carts used to carry luggage", "formats used to write the date" as in "I used to" | list of things (knife, money, tool ...) is too short | 8 |
| "properties and uses of", "surprising uses of", "Rewrite this in English", "table of content", "eating contests", "software project managers", "house chores", "fun projects" | single signs | 1 to 3 each |
| "US GDP", "US NATO troops", "US CEO" = "us" | US beside another word in capitals. In news this is likely (I) | 2 |
| "icky" = "eye-key", "accross" = "ay-c-c-ross", "uhoh", "ughh", "fatso", "shutup" | the small network; the old letter rule was right by luck | 1 to 3 each |
| "Deer live in", "Mice live in", "Long Live the King" = "lyve" | rule for a name before "live", rule for a capital L | 0 |
| "more content with my life" as in "the content of a box" | "more" before it | 3; first round right |

**Against the first round** in the same texts I read the changed two-sound words: about 60 are better, about 30 are worse (bow 7, content 3, project 3, live 2, uses, lives, object, contract, contests ...). So the gain stays, but not for each word.

## A short repair, tried (M)

`check/second-repair.diff` (6 places, for `engine/words.js`; not applied on this branch) repairs bow, "does he use", "is it used to", "in a row because", "just read", "close one".
In 4.8 million words it changes 33 places. I read all: all 33 are better. `must.mjs` stays 42 of 42, my own sentences stay 171 of 180, my probes go from 2 to 17 of 31.
That only 33 places change shows also how rare these faults are in written text. In speech-like input ("does he use ...") they can be more frequent (I).

## Rules that fit only the test sentences

Some are close to it, none does harm (R):
- `minute`: the list after the word holds "species, teeth, sea, quantity"; `close`: "early, down, their, its"; `proceeds`, `bologna`, `recoils`: single words from the homograph data or set B.
- `live`: a name at the start of the sentence and "at, in, on, from" after it was made for "Adele live at Wembley". It makes "Deer live in the woods" wrong.
- `used`: the list of things was made from seen sentences ("knife", "brick", "needle"). It misses brush, pen, carts, formats, approaches.
- My own sentences show no fall against the test sentences: 95 % right (171 of 180).

## Each claim

1. **must.mjs 42 of 42; before 3 and 40: holds** (M, page folder that I made again).
2. **162 two-sound words 67 / 81 / 90 %, other part 66 / 81 / 89 %: holds.** I ran `gold.py` again: 67.2 / 80.9 / 89.7 and 66.3 / 81.2 / 89.5.
3. **1,500 / 426 / 262 against automatic tags; 15 to 20 real faults: not checked.** The table of 20 words: not checked. My 330 places give more real faults in technical questions.
4. **Set B about 0.9 in 1,000; sets B and C not more wrong: holds for B.** I find the same 13 places and judge them the same (9 better, 2 neutral, 2 worse). C: not checked.
5. **Right to wrong 2.8 %, 1.0 %, 0.6 %: the three counts are not repeated.** My new texts give 1.1 %, so "at the limit" holds. "0.6 %" looks too good for new text.
6. **At most 1 of 200 chat places from right to wrong: holds in part.** I found 4 of 150 in my sample and 57 of 5,124 in the full list.
7. **Points 1 to 6 of check.md repaired: holds** for the phrases in the table. Two of the same kinds come back beside the tested phrases: "Just read your message" (point 2) and "Close one eye" (point 4).
8. **Phrases wrong in both forms, now right: holds** (they are in the code and in my runs: Loughborough, fajitas, close early; the others R).
9. **Older persons 90 comparisons, unchanged texts: holds.** 90 comparisons, 0 different; 60 of my own unchanged texts as sound, 0 different (M).
10. **Speed: holds.** 3,000 invented words 1.07 s; 6,000 words 20 ms. First sound 135 to 149 ms. No error in 33 hard inputs. 3,000 words in capitals 0.65 s (before 0.02 s); nobody hears this in normal text.
11. **Weight: holds.** 4.9 KB over the first round with my packing, 5.2 KB in the report; 101 KB over people-live-23; without packing 13 KB and 151 KB.
12. **Page: holds.** `page.sh` makes the same folder again, bit for bit. page-check passes; page-fault and page-more: each fault has a message, 12 examples speak to the end, no errors.
    If `words.js` or `page.js` never comes, "Loading takes long" comes within 21 s (M). On 390 pixels the page is complete; my own sentences speak to the end.
13. **Page text: holds**, with two remarks. "About 1 of 100 changed words" agrees with my count. "About 1 wrong word in 1,000" is from set B, which the makers know by now; a full count in new text is N.
14. **data/changed-5000.txt: holds** (997 sentences, 1,324 places; I did not judge them again).

## What must change

Before it is published:
1. The link to the record goes to the wip branch (`scripts/page.py`). Change it when the work goes to master.

Recommended, short:
2. Apply `check/second-repair.diff`, then `must.mjs`, `new150.mjs`, `second-probes.mjs`, page-check.
3. "US" beside another short form in capitals (GDP, NATO, CEO, FBI) is the country.

Can wait: uses / used after "and" or a thing, "more content", "rewrite" as a verb, icky.

## Not tested
The ear of a person, Safari, iPhone, speech recognisers, news text.

## Files and sources
`check/new150.txt`, `check/new150.mjs` (179 sentences; the forms were written and pushed before the first run, cb1dc2097), `check/second-probes.txt`, `check/second-probes.mjs`, `check/second-wrong.txt` (the 57 places), `check/second-repair.diff`.
Texts, for the test only, nothing of them is in the engine: EmpatheticDialogues (Facebook AI; original CC BY-NC 4.0, the copy that I loaded says Apache-2.0), OpenAssistant oasst1 prompts (Apache-2.0),
TinyStories V2, part of the validation file (CDLA-Sharing-1.0; written by a language model). Random numbers 777, 11 and 5. `second-wrong.txt` holds only a few words of each place.
