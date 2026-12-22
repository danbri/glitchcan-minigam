# Geckopeach: the replacement test on the live man voice (2026-12-22)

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

1. **Both. The rule of the test gives "BOTH or not decided".** The gap is 11.1 +- 1.1 points (engine 12.7 %, recording 1.7 %). Real shapes alone
   close 61 +- 6 % of it. Real movement alone closes 46 +- 8 %. The difference with all four judges is 1.4 +- 0.8 points for the shapes (z 1.6; the same sign in
   four judges; limit of the rule 1.645). It is smaller with the second base man (+0.5 +- 1.1) and has no fixed sign with the parts of another man (+1.5 +- 1.4 and -0.9 +- 1.0). (measured)
2. **The place of the fault is clear: the 30 ms on each side of a phone boundary, under 2.5 kHz.** Real frames in this zone close 80 +- 4 %; the envelope
   under 2.5 kHz closes 91 +- 4 %. The centres (more than 30 ms from a boundary) close 4 +- 9 % (15 +- 9 % with Whisper as the fourth judge). In about equal time (36 and
   34 % of the speech), the boundaries give 3.2 +- 1.1 points more than the centres (four judges). Moonshine (8.4 +- 2.5) and HuBERT (4.6 +- 1.4) show this; Parakeet (-0.5 +- 0.9) and
   Whisper (0.1 +- 1.4) do not. The second base man agrees in direction (1.9 +- 1.3), and with the donor's parts it is 4.4 +- 1.8 (bdl) and 6.1 +- 1.4 (aew). (measured)
   So a better vowel shape at the centre alone helps little. The sounds are wrong while they change, and there the wrong
   shapes of the neighbours and the wrong movement both have a part.
3. **Classes:** vowels are first (34 +- 9 % with bdl, 51 +- 9 % with aew; Moonshine only for aew). /l r w y/ are second (29 +- 6 %; 15 +- 12 %).
   Stops and affricates are third (21 +- 6 %). They pass the rule with bdl, but only by the sign of a
   zero gain from the donor (+0.5 +- 2.7), and with the base aew the gain is also zero. So I call them not confirmed. Nasals (9 +- 5 %)
   and fricatives (7 +- 8 %) have no proved share.
4. **The repairs and the joint step closed one third of the old gap:** 16.5 to 11.1 points (-5.5 +- 1.0). They closed it in the first 15 ms round the
   boundaries (6.2 +- 1.2 points), in the vowels (4.6 +- 1.1) and in the centres (3.7 +- 1.0). They took the same amount from the shapes (4.0 +- 1.2) and from the movement
   (4.1 +- 1.1). The shares of the stops, of /l r w y/ and of the nasals did not become smaller (+0.8, +0.2, +0.9, each +- 1.0 to 1.4).
5. **A large part of this gap comes from the speed of the speech.** bdl needs 25 % less time for the sentences than the engine's own rule. At its own times the engine has 6.5 +- 1.1 points
   fewer errors (two judges; HuBERT does not agree: 0.0 +- 1.5). With 1.5 times faster articulators at the recorded times, the engine gains 3.7 +- 0.9 points
   (two judges). **But at the engine's own rate the same change LOSES 2.1 +- 0.7 points.** The difference between the two is 5.7 +- 1.1, in both judges. So the articulator
   speed must follow the speech rate. One faster setting for all rates is wrong.
6. **No simple knob closes the gap at the engine's own rate.** Faster consonant articulators -2.2 +- 1.0, vowel targets 1.2 times wider -1.6 +- 0.7, fricative
   releases 20 ms earlier -1.2 +- 0.7, /l r w y/ releases 20 ms earlier +0.2 +- 0.5. The joint step put the live voice at a local optimum for its own rate.

## 2. Material and method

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

Base bdl, 98 sentences, three judges. "Old" is the voice of 2026-12-20 (gap 16.5). aew: 65 sentences, gap 14.0 +- 2.5, Moonshine only. "Donor" is fixD (64 or 65 sentences,
Moonshine; bdl base, and aew base).

| real part in the engine | time, % | gain, points | share, live % | share, old % | share, aew % | donor, bdl % | donor, aew % (2 judges) |
|---|---|---|---|---|---|---|---|
| envelope under 2.5 kHz | 100 | +10.1 +- 1.0 | 91 +- 4 | 90 +- 3 (2 judges) | 79 +- 10 | 95 +- 4 | 81 +- 8 |
| envelope over 2.5 kHz (2 judges) | 100 | +2.4 +- 1.2 | 20 +- 9 | not run | not run | 6 +- 15 | not run |
| within 30 ms of a boundary | 66 | +8.9 +- 1.1 | 80 +- 4 | 89 +- 3 (2 judges) | 78 +- 7 | 71 +- 7 | 59 +- 11 |
| within 15 ms of a boundary | 36 | +4.6 +- 1.0 | 42 +- 7 | 65 +- 4 | 49 +- 11 | 24 +- 13 | 49 +- 9 |
| centres (more than 30 ms away) | 34 | +0.4 +- 1.0 | 4 +- 9 | 25 +- 7 | 23 +- 14 | -7 +- 14 | -20 +- 23 |
| SHAPES (path through the centres) | 100 | +6.7 +- 1.1 | 61 +- 6 | 64 +- 5 | 61 +- 10 | 44 +- 12 | 33 +- 13 |
| MOVEMENT (the rest) | 100 | +5.0 +- 1.2 | 46 +- 8 | 56 +- 5 | 54 +- 14 | 37 +- 11 | 43 +- 11 |
| vowels | 41 | +3.7 +- 1.2 | 34 +- 9 | 51 +- 6 | 51 +- 9 | 39 +- 10 | 41 +- 11 |
| /l r w y/ | 13 | +3.2 +- 0.7 | 29 +- 6 | 21 +- 7 (2 judges) | 15 +- 12 | 21 +- 8 | not run |
| stops and affricates | 17 | +2.4 +- 0.7 | 21 +- 6 | 19 +- 6 (2 judges) | 6 +- 11 | 2 +- 14 | -5 +- 11 |
| closures / releases (2 judges, 64 sentences) | | +0.9 +- 1.2 / +1.2 +- 1.0 | 7 +- 9 / 9 +- 7 | not run | not run | 11 +- 10 / 20 +- 10 | not run |
| nasals | 10 | +1.0 +- 0.6 | 9 +- 5 | 9 +- 5 (2 judges) | 14 +- 9 | -4 +- 10 | not run |
| fricatives and /h/ | 19 | +0.7 +- 0.9 | 7 +- 8 | 23 +- 7 (2 judges) | -18 +- 19 | 16 +- 12 | not run |
| local timing only (at most 60 ms) | 100 | +2.7 +- 0.8 | 24 +- 7 | 22 +- 6 (2 judges) | -7 +- 13 | 9 +- 12 | not run |

The shares do not add to 100 %, because one word can be repaired in more than one way.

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
| engine at the recorded times, against its own times | +6.5 +- 1.1 |
| (the same) minus the effect of the same change on the recording | +9.2 +- 1.3 (Moonshine +12.8 +- 2.1, Parakeet +5.7 +- 1.3) |
| the engine's slow-rate frames, only made shorter | +4.1 +- 1.6 of the 6.5 |
| what is worse because the engine moves at the fast rate | +3.2 +- 1.5 of the 6.5 |

So the rule timing and the rule f0 are almost as good for the words as those of a second man. The engine's sound is much more sensitive to short phones than
real speech. HuBERT large does not show the gain at the own times (0.0 +- 1.5), so its size is uncertain.

## 5. Which physical part makes each share

### 5.1 Measured on the engine

The engine rendered again with one change at a time (`scripts/variants.mjs`; no source changed). 98 sentences, two judges. These conditions are later additions. They do not decide a rule.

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
| vowel targets 1.2 times further from the mean | -0.5 +- 0.9 | -1.6 +- 0.7 |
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
| vowel centres: size of the changes with the context | **0.62 / 0.63** | 0.94 / 1.02 | 0.67 |
| /l r w y/ centres: mean error, dB | 4.9 / 5.5 | 2.6 / 3.9 | 4.9 |
| nasal centres: mean error, dB | 6.3 / 9.3 | 4.1 / 5.0 | 5.8 |
| nasal spectral contrast under 500 Hz, dB (base 4.8 / 4.7) | 2.6 / 2.7 | 4.4 / 4.7 | 2.6 |
| stop release: mean error, dB | **9.8 / 12.1** | 5.4 / 4.9 | 12.3 |
| stop release: level against the vowels, dB (base -18.4 / -15.9) | -22.4 / -23.2 | -13.9 / -19.2 | -26.0 |
| delay of the change stop to vowel, ms | 7.9 / 5.9 | 0.4 / -1.2 | 10.9 |
| delay of the change /l r w y/ to vowel, ms | 9.9 / 7.6 | 2.1 / -2.5 | 8.4 |
| delay of the change fricative to vowel, ms | 8.2 / 8.0 | -0.6 / -0.2 | 7.8 |
| delay of the change nasal to vowel, ms | 11.0 / 4.9 | 0.7 / -1.0 | 15.7 |
| speed of the change vowel to vowel (base 4.7 / 4.4) | 1.7 / 2.0 | 6.1 / 4.1 | 1.9 |

Formants (LPC, scaled to each speaker, against bdl): the engine's vowel space is 0.64 (F1) and 0.69 (F2) of the real one; the two other men have 0.92 to 1.17 and 0.88 to 0.93. It is the same in vowels
longer than 70 ms, so the cause is the target, not a lack of time. The joint step made it smaller (0.72 and 0.78 before). /iy/ has F1 396 Hz (bdl 317), /ae/ F1 561 (659), /w/ F2 1114 (847), /r/ F1 348 (468).
F2 of /l/ is lowest near its end (941 Hz at 70 % and 972 Hz at 90 % of the phone); in the three men it is lowest at the centre and then rises (1117 to 1215 Hz at 90 %).

Cause in the planner (read in the source and measured in `reltime.json`): the opening of /l r w y/ and of the fricatives STARTS at the end of the segment. So half of
the way is done 15 to 26 ms after it. The planner starts the stops and the nasals earlier, by their break time.

### 5.3 Reading (inferred from 3, 5.1 and 5.2)

- **Articulator speed and timing: the largest part that the engine itself showed (31 % of the gap at the fast rate).** All articulators must change together (consonants alone
  +1.6, vowel modes alone +0.6, together +3.7; interaction +1.5 +- 0.9, not proved). The speed must grow when the phones are shorter.
- **Coarticulation and vowel shapes: the shape half.** On average, the vowel centres are as near to bdl as those of another man. But they are too equal: they change with the context by only 0.6 of
  the real amount, and the vowel space is too small. A uniform enlargement does not help, so the direction of each change must be right.
- **/l r w y/: shapes AND movement.** Their movement has no relation to the real one, and the joint step did not touch this share.
- **Release noise of /t k g/:** 4 to 7 dB too weak and 10 to 12 dB away in shape. The replacement gain is proved with bdl and not confirmed with the other speakers.
- **Nasals:** wrong low spectrum (a contrast of half the real size), small share of the words.
- **Source and noise outside the releases:** no share for the words was found. The envelope closes all of the gap, with the engine's own excitation (fix:env 101 +- 1 %).
- **Over 2.5 kHz:** a small share with bdl (+2.4 +- 1.2) that the second man's parts do not confirm (+1.1 +- 2.9).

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

## 7. Order of work

The sizes are expectations (inferred), not results. The gap at the engine's own rate is smaller: 6.5 +- 1.0 points (raw audio, two judges; engine 7.8 %, recording 1.3 %).

1. **Make the articulator speed depend on the speech rate** (phone time), all articulators together, with the live values unchanged at the live rate. Expected: 3 to 4 points at bdl's rate,
   about 0 at the present rate. It is the way to a faster voice (rate 1.1 to 1.3). A constant faster setting must not be used. At rate 1.2 the present test did not show a gain, so test it there first.
2. **/l r w y/: a new movement plan and new targets**, as one change: /w/ with a lower F2, /r/ with a higher F1, /l/ with its F2 minimum at the centre and an opening that starts before the end of
   the segment. An earlier opening alone gives nothing. Upper limit 29 +- 6 % of the gap at the fast rate (3 points); at the own rate perhaps 1 to 1.5.
3. **Vowel targets that depend on the context** (coarticulation), and a larger vowel space, as a joint fit and not as one factor. Upper limit 34 to 51 % for the vowels; the fit of the
   shapes already took 4 points. At the own rate perhaps 1 to 2.
4. **Release noise of /t k g/** (level and shape). Upper limit 1 to 2 points, with one speaker only.
5. **Nasal low spectrum.** Less than 1 point for the words. It is more a question for the naturalness.

Do not spend time (for the words) on: vowel centres alone, the source, the noise outside the releases, the band over 2.5 kHz, rule timing and rule f0.
A joint fit of the items 2 and 3 is better than single steps: each single change that I tried at the own rate lost points.

## 8. Limits and what was not run

- The main tables are at bdl's fast rate (median phone 70 ms). The live voice needs 33 % more time. The result at the own rate is inferred, except the variants of 5.1.
- The judges are recognisers. No person listened. No noise and no telephone band was tested.
- The straight path is one definition of "shapes". It also contains a part of the real transition, because a centre value of a short phone is itself a point of the movement.
  This is a reason why d1 (shapes) and d2 (boundaries) seem to disagree. The split of the stops is the least reliable.
- The class parts also move the aperiodicity and the voicing; the shapes and the movement move the envelope only.
- Not run: HuBERT and Whisper on the controls (brk, hum, fixD), on the variants and on the aew base; Whisper on the old voice, on the stops and on the bands; Parakeet on the aew classes in the reverse test; the old voice with the aew base; the old voice above
  2.5 kHz and with closure and release apart; variants of the engine with the aew times; any change made as a joint fit.
- The later conditions (EcR, variants, earlier openings) were added after I had read scores. They need a new test on unused sentences before anyone adopts a change.
