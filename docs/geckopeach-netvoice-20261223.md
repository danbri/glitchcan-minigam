# Geckopeach: the network voice in the browser (2026-12-23)

Work: branch `wip/geckopeach-netvoice`. Tools: `geckopeach/research/natural-20261222/port/`.
The network (`research/natural-20261222/ctrl/`; now `nets/y574.pkl`) makes mouth AND source of the physical engine from phones. This record is about the port to plain JavaScript, the stream and the trial voice on the page.
`ear` x 100: 0 = real speech, 100 = our live voices, lower is better. No person has listened, if the text does not say so.

## Answer (12:13 UTC, both parts)

1. **"Man 2 (trial)" speaks any text with its own timing and pitch**, both learned from the same man. No sound of a recording is played and nothing is taken from a recording of the text that it speaks; but the pitch uses a stored bank of 7,522 pitch movements measured in 574 of his training sentences. On 20 new texts that are not from the training corpus it has `ear` **50 +- 3**, the live man 111 +- 3 (paired -61 +- 5, better in 20 of 20), and **0 of 257 words wrong** for two recognisers (live man 6 and 3). [measured]
2. On the T20 texts: `ear` 42 +- 4 (live man 105, WORLD copy of the recordings 45, real speech 0). The milestone gate still says FAIL: fault7 is +0.88, the limit is 0.86. [measured]
3. Network on the page: `y574`, 327 KB, 8 bit. Timing data 136 KB. It reads numbers, money, times, dates and usual abbreviations.
4. Weakest point: the end of yes/no questions (a rule, because the training speech has no rise). Also not known: a person's opinion, iPhone, Safari.
5. The present voices give the same bytes as on master: five voices, speech and song (12:13 UTC). `tools/check.mjs` and the page test pass. [measured]
6. A newer network, `w574` (11:55 UTC), also runs in the page's code. From text it is not better on V (-0.6 +- 1.3), so by the rule it does not replace `y574`.

No person has listened. To hear: https://danbri.github.io/glitchcan-minigam/geckopeach/?voice=man2 (this version only when the branch is on master), or the file in part 2.

## Part 2: the voice with its own timing and pitch (rules written 11:27 UTC, before any result)

The two parts are joined: the timing model (`src/prosody.js`, docs/geckopeach-prosody4-20261223.md) and the network voice (part 1, below). Folder: `geckopeach/research/natural-20261222/join/`.

J1. **Network: `y574`**, because the controller work chose it on V by its own rule (ear 66 against 74). Check with the new timing, V texts, through the page's code: `x400` is kept only if `y574` is worse by more than 2 paired SE.
J2. **The join is correct** when, for the T20 texts at the same phone times and closure instants, the inputs of the network from the page's code are those of the Python tool (`pros/say.py`), largest difference 0.001, except where the Python tool had to use another phrasing of the text.
J3. **The new timing goes into the page** if, on the V texts, `ear` is better than with our old rules (rate 1.3) by more than 2 paired SE, and the words wrong are not more than 2 points worse.
J4. **Two sets of 20 new texts, none from ARCTIC**, both written now: 5 Harvard sentences, 4 questions, 4 with numbers, 3 with names, 4 long. `texts-d.json` (D) is for finding faults and for choices. `texts-n.json` (N) is the test: nobody renders, hears or scores it before the code is frozen, then one time.
    Judges of the words: Whisper small.en and Parakeet-TDT 0.6b (two families). Text of the reference = the spoken words (`say`); digits of a judge are read in each usual way and the best one counts; words with the same pronunciation in CMUdict are equal. The same for all voices.
J5. **The test on N is passed** if: wrong words (mean of the two judges) are not more than those of the live man; `ear` is better than the live man by more than 2 paired SE; no crash, no unknown phone, no NaN; not more clicks for each second than in the recordings of V + 1; the level of a text is in +- 3 dB of the median text; no silence over 0.35 s where the text has no mark.
    The live man gets the text as the page gives it today. He is also scored with the spoken words, so that the gain of the text reading and of the voice are separate.
J6. A fault that a listener would hear at once is repaired on D, with a reason that is not only a score. After the test on N no repair is counted with N again.
J7. T20 texts are scored one time with the final code, for comparison with the earlier tables.

### Results of part 2 before the test (11:46 UTC) [measured, n = 20 texts each, paired]

| rule | result |
|---|---|
| J1, V texts, new timing | `y574` 42.9, `x400` 46.6 (-3.7 +- 1.4): `y574` is used |
| J2, inputs against the Python tool, 20 texts | closure instants 5e-7 s; the rest under 0.001 in 17 texts. In 2 texts the Python tool used another phrasing (a pause at another place changes weak words there); in 1 text the velum of the planner differs by 0.08 in 7 steps |
| J3, V texts, `y574`: new timing minus old rules at rate 1.3 | `ear` 42.9 and 59.2: **-16.3 +- 2.4**. Words wrong small.en 2 and 4, base.en 5 and 7 of 189: accepted |

Faults found on D and repaired:

| fault | repair |
|---|---|
| **Crash** at "and a ...": the planner makes a flap (DX) there and the timing model does not | phones are matched by place. The network never saw DX (0 of 20,000 phones in its data), so it gets D |
| Numbers, money, times, dates, "Dr.", "Mr.", "p.m.": "Dr." ended the sentence, "%" and "$" were not said, "1984" was a count | new `src/spoken.js` (only for this voice), 16 tests |
| A "?" had **no effect**: the training texts have no question mark, so the weights for it were never trained | rule: a yes/no question rises from its last accented syllable (low, then +5 semitones over the mean); a question with a question word falls. This is a rule from the literature (L* H-H%), not from the man: he reads his 5 yes/no questions with a fall. It costs `ear` +9 to +17 in the two texts where the end rises: the network never saw such an end |
| Long sentences ran on with no pause (24 syllables or more): the man read only short sentences | a stretch over 18 syllables (his 95 % point) gets a pause at a mark; over 24 with no mark, before a conjunction or preposition. After a long stretch in a long sentence the pause is 0.28 s or more (his short sentences have 0.15 s) |

D, first complete form: `ear` 46 +- 3, live man 108 +- 3. Words wrong (mean of two judges) 0.6 %, live man 4.3 % (2.8 % when he gets the spoken words). `tools/net-text-test.mjs`: 223 runs of odd, long and Harvard texts, 0 failed.
The code is frozen here, before the test on N.

### THE TEST: 20 new texts N, one time, code frozen (11:46 to 11:54 UTC) [measured, n = 20, paired]

From text only. 5 Harvard sentences, 4 questions, 4 with numbers, 3 with names, 4 long.

| voice | `ear` | near6 | near9 | fault7 | utmos | words wrong, Whisper small.en | Parakeet-TDT |
|---|---|---|---|---|---|---|---|
| live man, as on the page | 111 +- 3 | 104 | 133 | 97 | 111 | 6 of 257 (2.3 %) | 3 (1.2 %) |
| live man, gets the spoken words | 110 +- 3 | 103 | 131 | 99 | 107 | 3 (1.2 %) | 0 |
| **man 2** | **50 +- 3** | 41 | 69 | 47 | 44 | **0** | **0** |

Man 2 minus the live man: `ear` **-61.1 +- 4.8** (20 of 20 texts better), words -1.8 +- 0.8 points. Against the live man with the spoken words: -59.8 +- 4.8, words -0.6 points (3 wrong words in one judge: too few to say more).

| condition of J5 | result |
|---|---|
| words, not more than the live man | 0.0 % and 1.8 %: passed |
| `ear` better by more than 2 SE | 13 SE: passed |
| crash, unknown phone, NaN | none in N; none in 223 other runs: passed |
| clicks (recordings of V 1.6 for each second; limit 2.6) | 0.17 for each second. The four places that I looked at in one text are normal voice pulses of /i/: passed |
| level of a text (+- 3 dB of the median) | -0.5 to +0.9 dB: passed |
| silence with no mark (0.35 s) | longest 0.03 s: passed |

**J5: PASSED.** Weakest text: "Would you like a cup of coffee?" 92 (the others 18 to 66). The rise of the pitch at its end is my rule; the network never saw one.

### T20 from text, final code (11:55 UTC) [measured, n = 20]

`ear` **42 +- 4** (near6 34, near9 46, fault7 44, utmos 43). The WORLD copy of the recordings has 45 +- 4, the live man 105 +- 4, `x400` with our rules had 60 +- 3. Words wrong: small.en 6, Parakeet 1 of 202; live man 12 and 1.
Gate of the first milestone (`score.py`): **FAIL by a very small amount**: fault7 +0.88 +- 0.05 over the recording, limit 0.86. The other three parts are far inside.
Note: the measure likes usual speech. "As good as a WORLD copy" is a sentence about the measure and not about a listener.

### Page, final code (11:57 UTC) [measured, headless Chromium, 390 x 844]

`tools/net-page-check.mjs`: passed in both runs, no gap in 34 s of speech, no console error; I looked at the screenshot. The end of the test text is a question.

| | normal, 1 run | page thread made 4 times slower, 1 run |
|---|---|---|
| first sound, new page, nothing in the cache | 595 ms | 1,695 ms |
| new page, files in the cache | 272 ms | 796 ms |
| next presses (n = 5) | 111 to 166 ms | 184 to 704 ms |
| times and pitch for 34 s of text | not noted (88 ms for 27 s in the run before) | 564 ms |

The audio thread needs 26 % of one core. The start is a little later than with our rules, because all sentences get their times before the first sound. A text of some minutes would start late: not measured. The machine was shared (load 7).

To hear (31 s; no selection: the first text of the first four kinds of N; each time the live man, then man 2): `geckopeach/research/natural-20261222/join/clips/new-texts-man-then-man2.mp3`. All scores and transcripts: `join/results.json`.

### What is still wrong or not known

1. **No person has listened.** iPhone, Safari and Android are not tested.
2. The end of a yes/no question (see above). The clean repair is speech with questions in the training. Only then does the network know the sound of a rise.
3. One reading style: short read sentences of one man. In long texts each sentence starts new; there is no plan over a paragraph.
4. The four dead outputs of the network (part 1) are also dead in `y574`: `asp`, `hf`, `fr` at -9 and `place` at 42 in all 5,242 steps of T20 [measured]. So there is still no breath at the glottis and no hiss inside the mouth. This is a repair for the training.
5. N is used now. The next test needs new texts.
6. A word that is not in the dictionary still goes through simple letter rules (none in D and N).

### A better network came during the work: `w574` (rule J8, written 12:03 UTC, before any score of its port)

The controller work published `w574` at 11:55 UTC (V 62, `y574` -5 +- 1 by its rule). It has 29 outputs: also 5 bands of noise from the glottis (so there is breath now) and 2 more shape modes of the tube. This needs new code in `src/net-voice.js`, `src/control-voice.js` and the export tool.
J8. The code is accepted if the tracks agree with Python (0.001 of the range with 32 bit) and the sound of `x400`/`y574` does not change by one bit. `w574` replaces `y574` on the page if, on the texts of V with the new timing, `ear` is better by more than 2 paired SE and words wrong are not more than 2 points worse.
    The set N is used. The final voice then gets one test on a third set, `texts-e.json` (20 new texts of the same kinds, written now), with the conditions of J5. T20 one time for the table.

**Result (12:13 UTC) [measured, V, n = 20, paired]: `y574` stays on the page; `w574` is ready but not in use.**

| | result |
|---|---|
| tracks of `w574`, page code against Python, T20, 5,242 steps | largest difference 1.1e-6 (32 bit), 0.033 (8 bit, `n3`) |
| sound of `w574`, page code minus Python, same times and pitch | `ear` +0.9 +- 1.9 (near6 +3.8 +- 1.0) |
| **from text, new timing: `w574` minus `y574`** | `ear` 42.3 and 42.9: **-0.6 +- 1.3: not better by 2 SE** |
| words wrong of 189, `w574` and `y574` | small.en 1 and 0, Parakeet 3 and 2 |
| `y574` with the new code | same bytes (3 texts of N) |

With the recorded times `w574` was better in the controller work (-5 +- 1). With the usual times of our timing model that gain is not there. The cause is not known.
`w574` has breath at the glottis: its bands `n0`, `n2` and `n3` move by 4 to 6 in ln. The old outputs `asp`, `hf`, `fr` and `place` are still dead. The measure may not hear a small breath: a person must compare the two.
To use it: `python3 geckopeach/tools/export-net.py geckopeach/research/natural-20261222/ctrl/nets/w574.pkl geckopeach/data/net-man2.bin --bits 8`. Its noise bands were not tested in the page itself (only in Node with the same classes).
Because the page keeps the network that passed on N, the third set `texts-e.json` was NOT used. It is fresh for the next network.

# Part 1: the port

### Answer of part 1 (11:25 UTC; timing and pitch from our rules)

The voice on the page is `x400`, the better network of the controller work (09:47 UTC). The first results below are for `n400`.

1. **The network runs in the browser without a library.** With 32-bit weights, JavaScript and Python differ by at most 8.3e-7 of the range of a track (T20, 5,242 steps, 22 tracks). The file has 8-bit weights: **327 KB** (289 KB with gzip), largest difference 1.8 %, `ear` -0.2 +- 0.1 against 32 bit on V. [measured]
2. **The sound is the same within the limit.** T20, `src/control-voice.js` minus the Python render, paired: **+1.1 +- 1.6** (67.2 and 66.1; limit 3.0). V: -4.4 +- 1.7. Words wrong on T20: 5.4 % and 4.0 % (+1.5 +- 1.3). [measured] This needed one repair (rule 10): before it, rule 3 failed with +4.1 +- 1.2. So T20 was scored two times for `x400`; the repair was chosen on V.
3. **It speaks from any text on the page**: voice "man 2 (trial)", timing and pitch from our present rules. On the T20 texts it has `ear` **60 +- 3**, the live man of today 105 +- 4 (paired **-44.7 +- 3.4**, n = 20), and 3.0 % words wrong (Whisper small.en) against 5.9 %. [measured, no value from a recording]
4. **Stream:** the first sound comes about 0.1 s after the press, 0.25 s on a new page with the files in the cache, 0.3 to 0.4 s with nothing in the cache (local server). No gap in 29 s of speech. The audio thread needs 20 to 24 % of one core. [measured in headless Chromium] **iPhone, Safari, Android and a slow connection: not tested.**
5. **The present voices did not change** (same bytes: five voices, speech and song) and `tools/check.mjs` passes. [measured]
6. **A fault in the networks, for the controller work:** 4 of the 22 outputs do not move at all, in `n400` and in `x400`. See "Dead outputs".

No person has listened. To hear: https://danbri.github.io/glitchcan-minigam/geckopeach/?voice=man2 (when the branch is on master), or
`geckopeach/research/natural-20261222/port/clips/man-man2-from-text.mp3` (the first four sentences of T20, from text: the live man, then man 2).

## Rules (written 2026-12-23 09:26 UTC, before any result)

1. **Same tracks.** JavaScript and Python get the same phones, times, closure instants and planner tracks of T20. The largest difference of each of the 22 tracks, as a part of its range, must be under 0.001 (weights as 32-bit numbers).
2. **Size of the weights.** 8 bit is accepted when, on the 20 held-out sentences V (not T20), the paired change of `ear` against 32 bit has mean + 1 SE of 2.0 points or less. If not, 16 bit with the same rule. If not, 32 bit.
3. **Same sound.** On T20: sound of `src/control-voice.js` with the accepted weights, minus the Python render, paired, mean of 3.0 points or less. If mean + 1 SE is more than 3.0, the record says "passed, not sure".
4. **Stream**, headless Chromium on this shared machine: first sound 0.5 s or less after the button when the files are in the cache; no gap in 30 s of speech; audio thread 50 % or less of real time.
5. **Present voices**: same bytes as origin/master for all five voices (speech) and for the song; `tools/check.mjs` passes.
6. Choices that only the live voice needs (silence before and after a sentence, jitter of the period) use physics, the training data, or V. T20 with the live pitch and times is scored once, at the end, for the report.
7. (09:37 UTC, before any score of the voice from text) **Speech rate of the trial voice.** Our rules speak the 20 texts of V in 84 s; the man of the recordings needs 49 s, and the network learned his short phones. Candidates: rate 1, 1.3 and 1.6 of the present rules, texts of V. A rate other than 1 is used
   only if `ear` is better than at rate 1 by more than 3 points and more than 2 paired SE, and the words wrong (Whisper small.en) are not more than 2 points worse. The live man is scored at the same rates, for comparison. Then T20 texts once with the chosen rate.

8. (10:20 UTC, before any score of the port of `x400`) **The better network of the controller work, `x400`** (more constants: equaliser of 24 terms, spectra of the noises, stored pulse shapes). Its new constants need new code in `src/control-voice.js`. Filter lengths come from the filter error only (under 0.5 dB, 60 Hz to 7.9 kHz), not from a score.
   Rules 1, 2 and 3 apply again, with `x400`. The rate stays 1.3. `x400` becomes the voice of the page only if, on the texts of V, its `ear` is better than that of `n400` by more than 2 paired SE, and its words wrong are not more than 2 points worse. Then the T20 texts one time. The sound of `n400` must not change by the new code.

9. (10:34 UTC) **The exact tube.** With `x400` rule 3 fails: T20 +4.1 +- 1.2 (V +0.9 +- 1.1), and the 2 to 4 kHz fault stays (-1.7 dB in vowels). New idea: run the engine at 48,000 / 1.059 = 45,326 samples per second. Then 43 sections of normal length ARE the training tube, with all side branches at the right place.
   It is accepted if, on V, the vowel difference at 2 to 4 kHz falls under 0.75 dB and `ear` (live minus Python) is not more than 1 point worse than at 48 kHz. Then T20 one time, for rule 3. If rule 3 fails again, the record says so.

   Result: **not accepted** (see "The exact tube").
10. (10:38 UTC) **Phase of the equaliser.** The training uses a zero-phase equaliser; mine is minimum-phase. Test: a symmetric filter (the same gain, 2.7 ms later). It is accepted if, on V, `ear` is better than with the minimum-phase filter by more than 1 paired SE. Then T20 one time, for rule 3. This is the last try; after it the record says what is true.

11. (11:15 UTC) **Exchange of the network file: `y574`** (the controller work published it at 10:45 UTC; same form, 8,000 more steps). No code may change. It replaces `x400` on the page if, on the texts of V, `ear` is better by more than 2 paired SE and words wrong are not more than 2 points worse. Then T20 one time: tracks (rule 1), sound (rule 3) and from text.

## Results

### `x400`: the voice of the page (10:23 to 10:44 UTC) [measured, n = 20 each, paired]

| test | result |
|---|---|
| tracks, JavaScript against Python, T20 (V) | 32 bit 8.3e-7 (9.5e-7), 8 bit 0.018 (0.020) of the range |
| 8 bit minus 32 bit, V | `ear` -0.2 +- 0.1: accepted |
| from text, V, `x400` minus `n400` | 65.4 and 79.0, **-13.7 +- 2.1**; words wrong 4 and 5 of 189: accepted (rule 8) |
| live minus Python, minimum-phase equaliser | V +0.9 +- 1.1; T20 **+4.1 +- 1.2: rule 3 fails** (UTMOS22 part +11.6 +- 3.0) |
| live minus Python, exact tube (rule 9) | V +2.2 +- 1.0; +1.3 +- 1.0 against the row before: not accepted |
| live minus Python, symmetric equaliser (rule 10) | V **-4.4 +- 1.7**; -5.4 +- 1.3 against the minimum-phase one: accepted. T20 **+1.1 +- 1.6: rule 3 passes** |
| words wrong on T20, live and Python | 11 and 8 of 202 (+1.5 +- 1.3 %) |
| T20 from text, first with the minimum-phase, then with the symmetric equaliser | 62, then **60** |

`n400` did not get the symmetric equaliser for its own results; its numbers below stay as they were.

### Exchange of the network file: `y574` (11:25 UTC) [measured, n = 20 each, paired]

**The file can be exchanged with no change of code.** Tracks against Python on T20: 32 bit 9.5e-7, 8 bit 0.031 of the range. The file has 327 KB.

| test | result |
|---|---|
| from text, V, `y574` minus `x400` | 59.2 and 61.0: -1.8 +- 2.0; words wrong 4 and 4 of 189. **Rule 11 is not met, `x400` stays on the page** |
| live minus Python | V -0.1 +- 2.1; T20 **+3.5 +- 1.2: over the limit of 3.0** |
| T20 from text, `y574` | 53.7; minus `x400` -6.6 +- 0.9; words wrong 4 of 202. This cannot choose, T20 is only a test |

T20 was scored although V said no: the script did both in one run. The two sets do not agree on the size of the gain. To use `y574` later: one command (see "How it works").
So the live sound is up to about 4 points worse than the Python render on T20 for `y574`; the exact tube in the training is the clean repair.

### The exact tube: why the spectrum was not equal (10:36 UTC) [measured on V]

The 2 to 4 kHz fault (see "Why the two are not equal") has a clear cause: **the training scales only the main tube with the length factor, not the pocket, the nose and the lateral branch.**

| live tube | vowels, 2 to 4 kHz | vowels, 4 to 7.6 kHz | nasals, 2 to 4 kHz |
|---|---|---|---|
| 46 sections, 48 kHz (on the page) | -1.5 dB | +0.3 dB | -1.8 dB |
| 43 sections, 45,328 Hz | -1.2 dB | +3.8 dB | -1.9 dB |
| the same, with pocket, nose and lateral branch at the length of the training | **+0.1 dB** | +0.4 dB | -0.7 dB |

So the exact tube repairs the spectrum. But `ear` did not become better (+1.3 +- 1.0), so rule 9 keeps 48 kHz. The code is in commit 40d03347b, not in the page.
If the training uses the tube of 46 sections with length 1, this question goes away.

### Weights, `n400` (09:33 UTC) [measured on V, n = 20, paired, same noise]

| weights | file | gzip | largest difference of a track | `ear` | against 32 bit |
|---|---|---|---|---|---|
| 32 bit | 1,213 KB | 1,123 KB | 0.00000065 | 83.2 | |
| 16 bit | 624 KB | 603 KB | 0.00007 | not scored on V | |
| **8 bit** | **323 KB** | **287 KB** | 0.014 | 83.2 | **0.0 +- 0.1** |

The difference is a part of the range of the track, on T20. Rule 2 accepts 8 bit. On T20, 8 bit against 16 bit: +0.1 +- 0.3. Each output of a layer has its own scale.

### The sound against the Python render, `n400` (09:37 UTC) [measured, n = 20 each, paired]

| sentences | live (JavaScript, 48 kHz) | Python | near6 | near9 | fault7 | utmos | `ear` |
|---|---|---|---|---|---|---|---|
| T20 (rule 3), 8 bit | 83.9 | 81.0 | +0.9 +- 0.9 | +2.3 +- 0.8 | +6.3 +- 2.4 | +2.0 +- 2.7 | **+2.9 +- 1.2** |
| V, 32 bit | 83.2 | 85.4 | +0.7 +- 0.7 | +0.9 +- 1.0 | -2.0 +- 2.4 | -8.3 +- 3.1 | -2.2 +- 1.2 |

Words wrong (Whisper small.en), live minus Python: T20 16 and 8 of 202 (+4.0 +- 1.8 %), V 21 and 17 of 189 (+2.1 +- 1.2 %). The new faults are mostly weak starts of words ("going" -> "willing", "go" -> "vote", "had" -> "would").
With other noise (seeds 8 and 9): T20 16 and 16 faults, V 16 and 18. So on T20 the loss is not chance of the noise; on V there is no clear loss (+2.1, -0.5, +0.5).
`ear` with seeds 8 and 9: V 83 and 83; T20 84 and 84.
The two sets have different signs. Thus the live sound has about the same `ear` as the copy, and the difference depends on the sentence. The noise samples also differ (inferred to be a part of it; not separated here).

### Why the two are not equal (10:01 UTC) [measured; T20 only tests, no choice]

Same tracks, but in vowels the live sound has +0.4 dB under 700 Hz, -0.4 dB at 0.7 to 2 kHz, **-1.5 dB at 2 to 4 kHz** and -0.4 dB over 4 kHz (n = 261 vowels of T20; V gives the same). `port/bands.py`.
The training tube has 43 sections, each 1.069 times longer. The live tube has 46 sections of the normal length (45.96 is exact, so the length is right). But the side pocket behind the larynx joins at section 6 in both, and that is not the same place: it should be at 6.41 live sections.
With the pocket at section 7, the 2 to 4 kHz difference falls from -1.4 to -0.5 dB, and 0.7 to 2 kHz becomes worse (-0.5 to -1.0) (`port/branches.mjs`, 5 sentences of V). The lateral pocket and the place of the velum change less than 0.3 dB in vowels. So a section number cannot repair it.
**The clean repair is in the training:** train, or only finish the training, with the tube of 46 sections at length 1 (`tract/consts.mjs` writes these constants; `fit.py --fixlen` is the example). Then training and page have the same tube. This is not tested for the network. For single fits the fixed tube was not better, but there each sentence had its own length; here all sentences share one.

### Rate (09:50 UTC) [measured on V, n = 20, from text only]

| voice, rate of our rules | `ear` | against man 2 at rate 1 | words wrong (Whisper small.en) |
|---|---|---|---|
| man 2, 1 | 94.8 | | 1.1 % |
| **man 2, 1.3** | **79.0** | **-15.8 +- 2.2** | 2.6 % (+1.6 +- 1.4) |
| man 2, 1.6 | 79.3 | -15.5 +- 3.7 | 4.8 % (+3.7 +- 1.8) |
| live man, 1 (as on the page) | 111.7 | | 4.8 % |
| live man, 1.3 | 102.9 | | 9.5 % |
| live man, 1.6 | 103.0 | | 19.6 % |

Rule 7: man 2 speaks at 1.3 times the rate of our rules. The slider on the page multiplies this. The rate of the live man did not change.

### T20 from text

(10:01 UTC; `x400` 10:43 UTC) [measured, n = 20, paired; text only, timing and pitch of our rules]

| voice | near6 | near9 | fault7 | utmos | `ear` | words wrong (small.en) |
|---|---|---|---|---|---|---|
| live man of today | 106 | 125 | 84 | 104 | 105 +- 4 | 5.9 % |
| man 2 with `n400` | 60 | 79 | 81 | 105 | 81 +- 3 | 3.0 % |
| **man 2 with `x400` (on the page)** | 50 | 68 | 54 | 69 | **60 +- 3** | **3.0 %** |
| `x400` minus live man | -57 +- 3 | -58 +- 3 | -30 +- 6 | -35 +- 8 | **-44.7 +- 3.4** | -3.0 % |

With `n400` the gain was only in the sound colour (near6, near9). With `x400` the two measures that hear machine faults (fault7, UTMOS22) are better too. "Better than the old voice" is measured; "natural" is not: 0 is real speech, and this is 60.

### Dead outputs [measured on T20; the cause is inferred]

In all 5,242 steps of T20, `asp`, `hf` and `fr` stay at their lower limit (-9 = no sound) and `place` stays at its upper limit (42 = the lips). `fc` is over 11,900 Hz in 96 % of the steps. So the network has **no breath at the glottis and no hiss inside the mouth**.
All its noise (/s/, /f/, /h/, the breath after /p t k/) is the simple noise source outside the lips, which no mouth shape colours. The likely cause: early in the training these outputs went into the flat part of their sigmoid, and there the gradient is almost zero.
This is a fault of the training, not of the port. It is a clear candidate for the high fault7 value (66 to 84, recording -44). The repair belongs to the controller work (for example a cost on raw values far from zero, or a start with the outputs in the middle). I did not test the effect.
`x400` has the same fault: `asp`, `hf`, `fr` at -9 and `place` at 42 in all steps of T20, `fc` over 11,350 Hz. [measured]

### Stream (11:00 to 11:15 UTC) [measured, `x400`, headless Chromium 1243, 390 x 844 with touch, 4 shared cores with a load of 11]

Time from the press to the first sound (without the 42 ms of this machine's sound output):

| | normal, 2 runs | page thread made 4 times slower, 3 runs |
|---|---|---|
| new page, nothing in the cache (dictionary 3.3 MB, network, modules; the load starts when the voice is chosen) | 311 and 404 ms | 928 to 1,330 ms |
| new page, files in the cache | 230 and 260 ms | 573 to 896 ms |
| next presses | 90 to 162 ms (n = 10) | 210 to 600 ms (n = 15) |
| gaps, in all presses and in 29 s of speech | 0 | 0 |

- The network runs on the page's thread in pieces of 0.1 s of speech, at most 4 s ahead of the sound.
- **A fault that the slow test found:** with the first version, 5 of 6 slow runs had gaps at a short or first text. Now the page measures its own speed and computes more speech before the start (20 pieces of spare time). After this: 0 of 3 runs with gaps. The price is a later start on a slow page thread, so the 0.5 s of rule 4 is not always kept there.
- Audio thread: 23 to 24 % of one core (from the system), 20 to 21 % by its own clock. `n400` needed 15 to 18 %; the longer filters of `x400` cost the rest. The slow test does **not** slow the audio thread.
- Memory: the page's script memory grows from 1 to 13 MB, most of it the dictionary. The whole page process after 20 s of speech: 330 MB with man 2, 324 MB with the present man, 156 MB with no voice.
- **Not tested:** iPhone, iPad, Safari, Android, a real network, a phone that locks its screen. If a phone is too slow, the voice waits (silence) and does not break; it counts these gaps.

### Page

Headless test `tools/net-page-check.mjs`: passed. Text typed, Speak by touch and by key, Stop, change to the present man and back, link `?voice=man2`, no console error, sound not silent (rms 0.09), screenshot at 390 x 844 looked at.
Buttons are native and have names. A long press on a control or on the drawing selects nothing (style read by the test; a real long press on iOS is not tested). For man 2, "Sing" and "Sound" are off.

## How it works

- `src/net-player.js`: text, our planner, the network in pieces. `src/net-voice.js`: the network, its features and the control format. `src/net-worklet.js`: the audio thread with `src/control-voice.js`. `data/net-man2.bin`: the weights.
- **A better network of the same form:** `python3 geckopeach/tools/export-net.py <best.pkl> geckopeach/data/net-man2.bin --bits 8`. No code changes for 22 outputs, with or without the constants of `net.py` `extras()`. A network with 29 outputs (`--wide`) needs new code; the tool refuses it. For a training tube of 46 sections with fixed length: `--sections 46 --fixlen` (not tested). Then run the two proofs (skill, "The network voice in the browser").
- **Other times and pitch (the timing agent):** `NetScore` takes phones with times and closure instants. `planSentences` is the only place that uses our rules.
- Each sentence is one utterance for the network, with 50 ms of silence before and 80 ms after, as in the training data (median 48 and 58 ms).

## What to do next

1. Train again without the dead outputs, and with the tube of the page (46 sections, length 1) (controller work), export, run the proofs.
2. Connect the timing model.
3. The owner listens on an iPhone: does it start, are there gaps, and does it sound better than "man"?
