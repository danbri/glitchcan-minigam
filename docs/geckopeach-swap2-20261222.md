# Geckopeach: the replacement test on the live man voice (2026-12-22)

**Corrected after the independent check, 2026-12-22.** The check is
https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/swap2-20261222/independent-check.md. It confirms the main result (shapes AND movement, within 30 ms of
the phone boundaries, under 2.5 kHz). Changes:

- Withdrawn: "the releases of /t k g/ are too weak". At the release the engine is LOUDER than bdl. /t d g/ are over the loudest of seven men, /k/ is inside their range. Only /p/ is too weak.
- Withdrawn: "the vowel space is too small". Seven real men put the engine inside their range.
- Withdrawn as a next step: "the articulator speed follows the speech rate". It has no measured gain at a usable rate.
- Table of section 3: the aew and the donor (bdl) columns now have two judges. /l r w y/ is proved with bdl only, and the order of vowels and /l r w y/ is not decided.
- WORLD makes the raw engine 3.5 +- 1.2 points better. The shares are shares of a smaller gap than the raw one.
- The voice of this test is the man BEFORE the hiss repair. Section 2 gives the commits.

Question: is the remaining gap to real speech in the MOVEMENT between the sounds (a better movement law) or in the SHAPES at the
centres of the sounds (a better shape model), and for which classes of sounds? Which part did the repairs and the joint step close?
Method: put parts of a real recording into the engine sound, and the reverse, and let speech recognisers write the words. This work measured only.
Nothing in `geckopeach/src/` or `geckopeach/data/` changed.

- First test, on the voice of 2026-12-20: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-swap-20261221.md
- Questions, conditions and decision rules, pushed before the first score (2026-12-22, 13:51 UTC), and all later changes with their times:
  https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/swap2-20261222/README.md
- All tables: https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/swap2-20261222/tables.md
- Score rows and transcripts (`rows.jsonl.gz`), tracks, formants, scripts: https://github.com/danbri/glitchcan-minigam/tree/master/geckopeach/research/swap2-20261222

## 1. Short answer

Numbers are word errors in percentage points, +- one SE (paired bootstrap over sentences). bdl base: 98 sentences, mean of three judges (Moonshine base,
Parakeet-TDT, HuBERT large) unless the text says other. The engine has the recorded phone times and f0. All signals go through WORLD.

1. **Both. The rule of the test gives "BOTH or not decided"; read it as "not decided".** The gap is 11.1 +- 1.1 points (engine 12.7 %, recording 1.7 %). Real shapes alone
   close 61 +- 6 % of it. Real movement alone closes 46 +- 8 %. The difference with all four judges is 1.4 +- 0.8 points for the shapes (z 1.6; the same sign in
   four judges; limit of the rule 1.645). It is smaller with the second base man (+0.5 +- 1.1) and has no fixed sign with the parts of another man (+1.5 +- 1.4 and -0.9 +- 1.0). (measured) "Shapes" here is a straight path
   through the centres of the phones, not the shape of the vocal tract. It also holds a part of the real transitions. "Movement" is the rest, not the movement law of the engine.
2. **The place of the fault is clear: the 30 ms on each side of a phone boundary, under 2.5 kHz.** Real frames in this zone close 80 +- 4 %; the envelope
   under 2.5 kHz closes 91 +- 4 %. The centres (more than 30 ms from a boundary) close 4 +- 9 % (15 +- 9 % with Whisper as the fourth judge). In about equal time (36 and
   34 % of the speech), the boundaries give 3.2 +- 1.1 points more than the centres (four judges). Moonshine (8.4 +- 2.5) and HuBERT (4.6 +- 1.4) show this; Parakeet (-0.5 +- 0.9) and
   Whisper (0.1 +- 1.4) do not. The second base man agrees in direction (1.9 +- 1.3), and with the donor's parts it is 4.4 +- 1.8 (bdl) and 6.1 +- 1.4 (aew). (measured)
   Without Moonshine the difference is only 1.4 +- 0.9 (checker). The checker also tested if short phones are the reason (one base man, two judges): whole phones of 60 ms or less gain 1.9 +- 1.0 points,
   the edges of the longer phones 6.2 +- 1.1 (difference 4.3 +- 1.1). So the edges are the better explanation.
   So a better vowel shape at the centre alone helps little. The sounds are wrong while they change, and there the wrong
   shapes of the neighbours and the wrong movement both have a part.
3. **Classes:** the vowels (34 +- 9 % with bdl, 45 +- 9 % with aew, two judges for aew) are the only class with a gain in all four sets. /l r w y/ (29 +- 6 %) are proved with bdl only: aew gives
   10 +- 12 % and the donor's parts 10 +- 8 %. The order of these two is not decided (vowels minus /l r w y/: +0.5 +- 1.1 points; the vowels have 41 % of the time, /l r w y/ 13 %).
   Stops and affricates have 21 +- 6 %. They pass the rule with bdl, but only by the sign of a
   zero gain from the donor (+0.6 +- 1.6), and with the base aew the gain is also zero. So I call them not confirmed. Nasals (9 +- 5 %)
   and fricatives (7 +- 8 %) have no proved share.
4. **The repairs and the joint step closed one third of the old gap:** 16.5 to 11.1 points (-5.5 +- 1.0). They closed it in the first 15 ms round the
   boundaries (6.2 +- 1.2 points), in the vowels (4.6 +- 1.1) and in the centres (3.7 +- 1.0). They took the same amount from the shapes (4.0 +- 1.2) and from the movement
   (4.1 +- 1.1). The shares of the stops, of /l r w y/ and of the nasals show no change (+0.8, +0.2, +0.9, each +- 1.0 to 1.4;
   two judges), but this does not exclude a change of 2 to 3 points, which is as large as these shares.
5. **A part of this gap comes from the speed of the speech; its size is not certain.** bdl needs 25 % less time for the sentences than the engine's own rule. At its own times the engine has 4.3 +- 1.0 points
   fewer errors (three judges: Moonshine 8.8 +- 1.9, Parakeet 4.2 +- 1.0, HuBERT 0.0 +- 1.5; without HuBERT 6.5 +- 1.1). With 1.5 times faster articulators at the recorded times, the engine gains
   2.6 +- 1.2 points in raw audio (3.7 +- 0.9 through WORLD). **At the engine's own rate the same change LOSES 2.1 +- 0.7 points in raw audio** (2.6 +- 0.8 through WORLD). The difference
   between the two is 4.7 +- 1.3 raw and 6.3 +- 1.0 through WORLD (two judges, the same sign in both; the values 2.6 +- 1.2, 2.6 +- 0.8, 4.7 and 6.3 are from the checker).
   One faster setting for all rates is wrong. A speed that follows the rate has no measured gain at a usable rate: at rate 1.2 the faster articulators give -0.6 +- 0.9.
6. **WORLD repairs the engine.** The raw engine at bdl's times has 16.6 % errors, the same sound through WORLD 13.1 % (3.5 +- 1.2 points better; Moonshine 6.3 +- 2.2, Parakeet 0.8 +- 0.8). The
   raw gap at bdl's times is 15.4 +- 1.6 points, not 11.7 +- 1.2 (two judges). So the shares are shares of a smaller gap. The reason for this repair is not known (phase, pulse shape or f0 smoothing).
7. **No simple knob closes the gap at the engine's own rate.** Faster consonant articulators -2.2 +- 1.0, vowel targets 1.2 times wider -1.6 +- 0.7, fricative
   releases 20 ms earlier -1.2 +- 0.7, /l r w y/ releases 20 ms earlier +0.2 +- 0.5. Only a few
   knobs were tried, each with one step in one direction, and Moonshine carries most of the losses. So "the voice is at a local optimum" is not proved.

## 2. Material and method

- **Voice:** the man of commit d9f3f98c4 in the source tree of 4dcae4c5a (branch `wip/geckopeach-swap2`), before the hiss repair (5114a1411, 16:39 UTC). The rules were pushed as
  4dcae4c5a (13:51 UTC) and 2b1670d11 (13:54 UTC): https://github.com/danbri/glitchcan-minigam/commits/wip/geckopeach-swap2 . These two hashes are the proof of the time, so keep that branch
  or a tag. On master the same commits are c4b802b30 and cfe641e18; they were rebased at 20:32 UTC, and their tree has the LATER voice with the lower hiss.
- **Sentences:** 100 CMU ARCTIC prompts, random from 590 that are in no committed file of this project. None is shared with the first test. No
  Harvard sentence was used. Two fell out (one in the alignment, one with a different phone sequence): 98 stay. The tiers with controls use a random subset of 64 or 65.
- **"Real speech"** is one speaker in each table: `bdl`, or `aew` for the second base. The donor (the second human) is `rms` for bdl and `bdl` for aew.
  So there are three speakers in total, all US men. That `aew` is a US man is from the corpus notes as I remember them; I did not check it.
- **Source and licence:** https://huggingface.co/datasets/MikhailT/cmu-arctic. The card says MIT. The original CMU ARCTIC has a free licence. No recording is
  in the repository, and the downloads are deleted.
- **Hybrids:** WORLD, 16 kHz, 5 ms frames, as in the first test. fix = the engine with a real part. fixD = the engine with the same part of the
  second human. brk = the recording with an engine part. hum = the recording with a part of the second human.
- **Shapes and movement (new).** Each phone has a node at its centre; a diphthong has two; a stop has one in the closure and one in the release. The path of straight lines through
  the nodes, in the log envelope, is the "shapes". The envelope minus this path is the "movement". Together they are the complete envelope.
  A floor of 40 dB and a limit on the level prevent bursts that come from the digital silence of the engine.
- **Judges:** Moonshine base and Parakeet-TDT on all conditions. HuBERT large on the main conditions of the live and the old voice. Whisper small.en on eight main conditions of the live voice. UTMOS22 for naturalness.
  Clean speech only.
- The old voice is the engine of master 92546e23 with the same sentences, times and method.

## 3. Shares of the gap

Base bdl, 98 sentences, three judges. "Old" is the voice of 2026-12-20 (gap 16.5). aew: 65 sentences, two judges (Moonshine and Parakeet), gap 8.9 +- 1.7. "Donor" is fixD (64 or 65 sentences,
two judges; gap 13.3 +- 1.6 for bdl and 8.9 +- 1.7 for aew). The first edition had Moonshine only in the columns "aew" and "donor, bdl": `table2.py` leaves out a judge that is missing for
one row of a block. The values here are calculated from `rows.jsonl.gz` with the same method.

| real part in the engine | time, % | gain, points | share, live % | share, old % | share, aew % (2 judges) | donor, bdl % (2 judges) | donor, aew % (2 judges) |
|---|---|---|---|---|---|---|---|
| envelope under 2.5 kHz | 100 | +10.1 +- 1.0 | 91 +- 4 | 90 +- 3 (2 judges) | 85 +- 7 | 87 +- 6 | 81 +- 8 |
| envelope over 2.5 kHz (2 judges) | 100 | +2.4 +- 1.2 | 20 +- 9 | not run | not run | -9 +- 14 | not run |
| within 30 ms of a boundary | 66 | +8.9 +- 1.1 | 80 +- 4 | 89 +- 3 (2 judges) | 67 +- 8 | 64 +- 8 | 59 +- 11 |
| within 15 ms of a boundary | 36 | +4.6 +- 1.0 | 42 +- 7 | 65 +- 4 | 44 +- 10 | 22 +- 11 | 49 +- 9 |
| centres (more than 30 ms away) | 34 | +0.4 +- 1.0 | 4 +- 9 | 25 +- 7 | 22 +- 13 | -11 +- 13 | -20 +- 23 |
| SHAPES (path through the centres) | 100 | +6.7 +- 1.1 | 61 +- 6 | 64 +- 5 | 51 +- 10 | 40 +- 11 | 33 +- 13 |
| MOVEMENT (the rest) | 100 | +5.0 +- 1.2 | 46 +- 8 | 56 +- 5 | 45 +- 13 | 29 +- 9 | 43 +- 11 |
| vowels | 41 | +3.7 +- 1.2 | 34 +- 9 | 51 +- 6 | 45 +- 9 | 36 +- 8 | 41 +- 11 |
| /l r w y/ | 13 | +3.2 +- 0.7 | 29 +- 6 | 21 +- 7 (2 judges) | 10 +- 12 | 10 +- 8 | not run |
| stops and affricates | 17 | +2.4 +- 0.7 | 21 +- 6 | 19 +- 6 (2 judges) | 5 +- 11 | 4 +- 12 | -5 +- 11 |
| closures / releases (2 judges, 64 sentences) | | +0.9 +- 1.2 / +1.2 +- 1.0 | 7 +- 9 / 9 +- 7 | not run | not run | 9 +- 8 / 14 +- 8 | not run |
| nasals | 10 | +1.0 +- 0.6 | 9 +- 5 | 9 +- 5 (2 judges) | 13 +- 9 | -4 +- 8 | not run |
| fricatives and /h/ | 19 | +0.7 +- 0.9 | 7 +- 8 | 23 +- 7 (2 judges) | -11 +- 14 | 14 +- 10 | not run |
| local timing only (at most 60 ms) | 100 | +2.7 +- 0.8 | 24 +- 7 | 22 +- 6 (2 judges) | -5 +- 10 | 7 +- 10 | not run |

The shares do not add to 100 %, because one word can be repaired in more than one way. They are shares of the gap THROUGH WORLD, for words in clean speech.

The donor's gain for /l r w y/ (bdl base) is +4.2 +- 1.8 points with Moonshine and -1.5 +- 1.3 with Parakeet. For aew it is +2.1 +- 1.8 and -0.3 +- 1.2. So the gain of /l r w y/ does not repeat outside bdl.

With Whisper as the fourth judge (same 98 sentences, gap 10.8 +- 1.1): SHAPES 60 +- 6 %, MOVEMENT 48 +- 7 %, within 15 ms 44 +- 7 %, centres 15 +- 9 %, vowels 38 +- 8 %, /l r w y/ 33 +- 6 %.

**Shapes against movement in one class** (difference = shapes minus movement, 2 judges): vowels +0.9 +- 1.2, stops +0.8 +- 1.0, /l r w y/ -0.1 +- 0.8, nasals -1.6 +- 0.9, fricatives
-0.1 +- 1.0. No class is decided. For the nasals, movement is probable with bdl (Moonshine -2.9 +- 1.6, Parakeet -0.3 +- 0.7) and not with aew (+1.0 +- 0.9).

**Interaction of shapes and movement:** +1.0 +- 1.4 points (Moonshine +2.3 +- 2.3, Parakeet -0.2 +- 1.4). There is no proof that one part needs the other. Mean effect over
both states of the other part: shapes 6.7 +- 0.9, movement 5.1 +- 0.8 (2 judges).

**The reverse test, engine part minus the part of the second human in the recording** (64 sentences, 2 judges): within 30 ms of a boundary 10.9 +- 1.5 points of damage, within
15 ms 3.0 +- 0.9, centres 2.0 +- 0.7; vowels 3.4 +- 0.9, /l r w y/ 1.1 +- 0.5, fricatives 1.1 +- 0.4, stops 1.2 +- 0.9, nasals 0.4 +- 0.4. A second human in the same places costs 0.2 to 1.5 points.

**Real movement on a simple path.** The real centres, joined by a 60 ms cosine and nothing more, give 11.4 % errors; this is 10.6 +- 1.4 points worse than the recording and no better than the
engine (14.1 %, difference 2.7 +- 1.8). The engine's own centres with the same simple law give 40.8 %. So the engine's present movement is much better than a simple law
(by 26.6 +- 2.3 points), and good shapes with a simple law are not sufficient. (measured, 64 sentences, 2 judges)

## 4. Timing and f0

| (two judges; 64 or 98 sentences) | points |
|---|---|
| the engine's rule timing on real envelopes, against real timing | +1.8 +- 0.5 |
| the timing of a second man on real envelopes | +1.0 +- 0.5 |
| rule timing against the second man's timing | +0.8 +- 0.5 (not proved) |
| rule f0 on the recording (Moonshine only) | +0.3 +- 0.3 |
| rule f0 on the engine (Moonshine only) | +0.5 +- 2.3 |
| engine at the recorded times, against its own times | +6.5 +- 1.1 (with HuBERT, three judges: +4.3 +- 1.0) |
| the engine through WORLD, against the raw engine, at the recorded times | -3.5 +- 1.2 (WORLD is better) |
| (the same) minus the effect of the same change on the recording | +9.2 +- 1.3 (Moonshine +12.8 +- 2.1, Parakeet +5.7 +- 1.3) |
| the engine's slow-rate frames, only made shorter | +4.1 +- 1.6 of the 6.5 |
| what is worse because the engine moves at the fast rate | +3.2 +- 1.5 of the 6.5 |

So the rule timing and the rule f0 are almost as good for the words as those of a second man. The engine's sound is much more sensitive to short phones than
real speech. HuBERT large does not show the gain at the own times (0.0 +- 1.5), so its size is uncertain. The gap at the own rate also depends on the judge: Moonshine 11.0 +- 1.7, Parakeet 2.1 +- 1.0.

## 5. Which physical part makes each share

### 5.1 Measured on the engine

The engine rendered again with one change at a time (`scripts/variants.mjs`; no source changed). 98 sentences, two judges. These conditions are later additions. They do not decide a rule.
The middle column is through WORLD (except "raw") and the right column is raw audio, so do not subtract one from the other. The checker rendered the first row again with the same path on both sides: raw +2.6 +- 1.2
at the recorded times and -2.1 +- 0.7 at the own times; WORLD +3.7 +- 0.9 and -2.6 +- 0.8.

| change | at the recorded (fast) times | at the engine's own times (raw audio) |
|---|---|---|
| all articulators 1.5 times faster | **+3.7 +- 0.9** (31 % of the gap) | **-2.1 +- 0.7** |
| all articulators 2 times faster | +3.0 +- 1.1 | not run |
| only the vowel shape modes 1.5 times faster | +0.6 +- 0.8 | not run |
| only the consonant articulators 1.5 times faster | +1.6 +- 0.8 | -2.2 +- 1.0 |
| all articulators 1.5 times faster, at speech rate 1.2 | - | -0.6 +- 0.9 (against rate 1.2) |
| all movements 10 ms earlier | +1.0 +- 0.9 | not run |
| /l r w y/ open 20 ms earlier | +1.3 +- 0.9 (raw) | +0.2 +- 0.5 |
| fricatives and affricates open 20 ms earlier | -1.7 +- 1.0 (raw) | -1.2 +- 0.7 |
| vowel targets 1.2 times further from the mean | -0.5 +- 0.9 | -1.6 +- 0.7 (Moonshine -3.1 +- 1.4, Parakeet -0.1 +- 0.4) |
| vowel targets 0.8 times | -2.1 +- 1.0 | not run |

(+ = fewer errors.)

### 5.2 Measured on the tracks (live engine and a second man, each against the base man)

| property | live engine | second man | old engine |
|---|---|---|---|
| /l r w y/: correlation of the movement with the real one (bdl / aew) | **0.06 / 0.03** | 0.51 / 0.48 | 0.04 |
| vowels: the same | 0.36 / 0.33 | 0.53 / 0.55 | 0.29 |
| nasals: the same | 0.18 / 0.14 | 0.39 / 0.40 | 0.17 |
| stops: the same | 0.31 / 0.21 | 0.28 / 0.33 | 0.25 |
| vowel centres: distance to the real ones, dB (bdl / aew) | 7.6 / 7.9 | 7.6 / 8.0 | 8.0 |
| vowel centres: spread of one phone between its places (all reasons together) | **0.62 / 0.63** | 0.94 / 1.02 | 0.67 |
| /l r w y/ centres: mean error, dB | 4.9 / 5.5 | 2.6 / 3.9 | 4.9 |
| nasal centres: mean error, dB | 6.3 / 9.3 | 4.1 / 5.0 | 5.8 |
| nasal spectral contrast under 500 Hz, dB (base 4.8 / 4.7) | 2.6 / 2.7 | 4.4 / 4.7 | 2.6 |
| stop release: mean error, dB (includes timing, see 5.3) | **9.8 / 12.1** | 5.4 / 4.9 | 12.3 |
| stop release: mean level in the time window of the BASE man's release, dB (base -18.4 / -15.9); not the level of the burst, see 5.3 | -22.4 / -23.2 | -13.9 / -19.2 | -26.0 |
| delay of the change stop to vowel, ms | 7.9 / 5.9 | 0.4 / -1.2 | 10.9 |
| delay of the change /l r w y/ to vowel, ms | 9.9 / 7.6 | 2.1 / -2.5 | 8.4 |
| delay of the change fricative to vowel, ms | 8.2 / 8.0 | -0.6 / -0.2 | 7.8 |
| delay of the change nasal to vowel, ms | 11.0 / 4.9 | 0.7 / -1.0 | 15.7 |
| speed of the change vowel to vowel (base 4.7 / 4.4) | 1.7 / 2.0 | 6.1 / 4.1 | 1.9 |

Formants (LPC, scaled to each speaker, against bdl): the engine's vowel space is 0.64 (F1) and 0.69 (F2) of the real one; the two other men have 0.92 to 1.17 and 0.88 to 0.93. It is the same in vowels
longer than 70 ms. The joint step made it smaller (0.72 and 0.78 before). **This does not show that the vowel space is too small.** It is a comparison mostly with bdl, over all vowel tokens and schwas at his fast
times. In stressed vowels the engine is inside the range of seven men: spread of F1 20.6 % (men 19.5 to 27.6), of F2 29.7 % (18.2 to 31.6), and bdl has the largest F2 spread of the seven
(https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-men-20261222.md). /iy/ has F1 396 Hz (bdl 317), /ae/ F1 561 (659), /w/ F2 1114 (847), /r/ F1 348 (468).
F2 of /l/ is lowest near its end (941 Hz at 70 % and 972 Hz at 90 % of the phone); in the three men it is lowest at the centre and then rises (1117 to 1215 Hz at 90 %).

Cause in the planner (read in the source and measured in `reltime.json`): the opening of /l r w y/ and of the fricatives STARTS at the end of the segment. So half of
the way is done 15 to 26 ms after it. The planner starts the stops and the nasals earlier, by their break time.

### 5.3 Reading (inferred from 3, 5.1 and 5.2)

- **Articulator speed and timing: the largest gain that a change in the engine itself showed at bdl's fast rate** (31 % of the WORLD gap; in raw audio 2.6 +- 1.2 points of 15.4). All articulators must change together (consonants alone
  +1.6, vowel modes alone +0.6, together +3.7; interaction +1.5 +- 0.9, not proved). The gain is measured only at a very fast speed. At rate 1.2 there is none (-0.6 +- 0.9), and rate 1.2 itself
  loses 2.1 +- 0.8 points here.
- **Vowel shapes: the shape half.** On average, the vowel centres are as near to bdl as those of another man. The spread inside one phone is 0.6 of the real one; the reason is not measured. This spread holds
  neighbours, stress, length, the chance variation of a person and analysis noise. The engine always says a phone in the same way, so a smaller spread is expected also with correct coarticulation.
  A uniform enlargement does not help.
- **/l r w y/: shapes AND movement.** Their movement in the complete envelope has a weak correlation with the real one (0.06; at most 0.16 with a constant shift of -20 to +40 ms, measured by the checker, so a simple
  delay is not the reason). But the relation is not absent: the change of F2 in /l/, /r/ and /w/ correlates 0.58, 0.69 and 0.64 with bdl (two other men 0.65 to 0.90).
- **Releases (corrected):** the bursts of /t k g d/ are louder than bdl's, not weaker. /t d g/ are over the loudest of seven men; /k/ is inside their range. By the method of the men study (level at the release itself) the engine has /t/ -6.9, /k/ -11.7, /g/ -9.1 dB against the means of seven
  men -11.5, -15.1, -14.1. At bdl's own times the checker measured engine and bdl: /t/ -8.5 and -10.7, /k/ -12.7 and -16.9, /g/ -10.2 and -16.1, /d/ -4.3 and -11.1. Only /p/ is weaker (-23.0 and -18.1).
  The value of table 5.2 (4 to 7 dB lower) is a mean of dB in the time window of the base man's release, so timing, closure silence and aspiration are in it. Do not make /t k g/ stronger.
  The replacement gain of the stops is proved with bdl and not confirmed with the other speakers.
- **Nasals:** wrong low spectrum (a contrast of half the real size), small share of the words.
- **Source and noise outside the releases:** no share for the words was found. The envelope closes all of the gap, with the engine's own excitation (fix:env 101 +- 1 %).
  This is true only after WORLD changed the source: WORLD alone makes the raw engine 3.5 +- 1.2 points better.
- **Over 2.5 kHz:** a small share with bdl (+2.4 +- 1.2) that the second man's parts do not confirm (-1.1 +- 1.8, two judges).

## 6. Naturalness (UTMOS22)

One automatic judge, bdl base, 98 sentences (reverse test: 64). It cannot decide between movement and shapes (rule 5). Nobody listened.

- Recording 4.36; through WORLD 3.79. Live engine at its own times 3.71 raw, 3.22 through WORLD; at the recorded times and f0 2.93 through WORLD. The old voice is 0.17 +- 0.02 lower in both cases.
  The gap at the recorded times fell from 1.03 to 0.85.
- **Envelope against prosody:** the envelope makes 0.47 +- 0.03 and the timing and f0 0.09 +- 0.02 (84 and 16 %), nearly as in the first test (87 and 13 %). Real timing and f0 lower the
  engine (-0.29 +- 0.02) but raise the real envelope (+0.47 +- 0.02). The interaction is +0.76 +- 0.03.
- **Shapes alone lower the engine by 0.17 +- 0.03, movement alone by 0.31 +- 0.02, both together raise it by 0.70 +- 0.03.** The interaction is +1.17 +- 0.03. A mixture of two men has
  the same problem (shapes of the second man in the recording -0.71, movement -0.63), so most of this is the cost of the mixture. Only one judge gives naturalness, so this interaction is not a proved claim.
- **Engine damage minus the damage by a second man:** within 15 ms of a boundary 0.60 +- 0.04, centres 0.11 +- 0.04 (about equal time); vowels 0.50 +- 0.03, /l r w y/ 0.24 +- 0.02, stops 0.15 +- 0.03,
  fricatives 0.11 +- 0.02, nasals 0.09 +- 0.02; engine shapes 0.44 +- 0.03, engine movement 0.38 +- 0.03. So the naturalness agrees with the words: both parts, at the boundaries, vowels first and /l r w y/ second.

## 7. Order of work (corrected)

The sizes are expectations (inferred), not results. The gap at the engine's own rate is smaller: 6.5 +- 1.0 points (raw audio, two judges: Moonshine 11.0 +- 1.7, Parakeet 2.1 +- 1.0; engine 7.8 %, recording 1.3 %).

1. **First repeat the replacement test at the engine's OWN times** (real parts moved to the rule timing), with two or more base men and the same judges for each. All shares of section 3 are from bdl's fast times.
2. **One joint fit of the changes at the phone edges, under 2.5 kHz** (movement and targets together), at the engine's own times. Start with the vowels and their edges, the only class with a gain in all four sets
   (upper limit 34 to 45 %). Then /l r w y/: /w/ with a lower F2, /r/ with a higher F1, /l/ with its F2 minimum at the centre and an opening that starts before the end of the segment. An earlier opening
   alone gives nothing. The upper limit for /l r w y/ is 29 +- 6 % with bdl and only 10 % with the other sets. Shorter closures of /t d g/ belong in the same fit. Use the range of the seven men as a
   limit, not bdl. That a joint fit is better than single steps is an inference, not a result.
3. **Find out why WORLD makes the raw engine 3.5 +- 1.2 points better** at the fast times. It is as large as the best knob, and it needs no new movement model.
4. **Nasal low spectrum.** Less than 1 point for the words. It is more a question for the naturalness.

**Withdrawn:** "articulator speed that follows the rate" as the first step (3 to 4 points were expected at bdl's rate). There is no measured gain at a usable rate (rate 1.2: -0.6 +- 0.9). Keep it as a later test, together with
rate 1.1, only if the owner wants a faster voice. **Withdrawn:** stronger releases of /t k g/, and a larger vowel space.

Do not spend time (for the words) on: vowel centres alone, a noisier source, the noise outside the releases, the band over 2.5 kHz, rule timing and rule f0.

## 8. Limits and what was not run

- The main tables are at bdl's fast rate (median phone 70 ms). The live voice needs 33 % more time. The result at the own rate is inferred, except the variants of 5.1.
- All shares are through WORLD, which repairs a part of the raw engine's errors (3.5 +- 1.2 points).
- The judges are recognisers. No person listened. No noise and no telephone band was tested.
- The straight path is one definition of "shapes". It also contains a part of the real transition, because a centre value of a short phone is itself a point of the movement.
  This is a reason why d1 (shapes) and d2 (boundaries) seem to disagree. The split of the stops is the least reliable.
- The class parts also move the aperiodicity and the voicing; the shapes and the movement move the envelope only.
- The aew base: Parakeet ran on all its main conditions, but the first edition did not use or name these rows. They are in the table now.
- Not run: HuBERT and Whisper on the controls (brk, hum, fixD), on the variants and on the aew base; Whisper on the old voice, on the stops and on the bands; Parakeet on the aew classes in the reverse test; the old voice with the aew base; the old voice above
  2.5 kHz and with closure and release apart; variants of the engine with the aew times; any change made as a joint fit.
- The later conditions (EcR, variants, earlier openings) were added after I had read scores. They need a new test on unused sentences before anyone adopts a change.
