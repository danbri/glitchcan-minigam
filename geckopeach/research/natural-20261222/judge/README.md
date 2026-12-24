# Does the judge agree with people? (started 2026-12-24, 05:59 UTC)

Branch `wip/geckopeach-judge` (from `master`). `ear` x 100: 0 = real speech, 100 = our old live voices, lower is better: the mean of near6, near9 (WavLM), fault7 (WavLM) and utmos (UTMOS22). Program: `../ear/ear.py`.
All choices of the last two days use it, and it was never tested against ratings by people. Here are ratings. No person has listened for this record.

**Checked by a second agent (2026-12-24, 10:55 UTC): `CHECK.md`.** `ear` stays. Corrections: the 2013 files (task EH2) were not in BVCC; the second opinion of P.808 (section 11, point 1) does not help for old kinds of voice; the liking for smooth in new voices did not come back in fresh files; 10 points between two versions of one voice are 0.1 to 0.16 MOS.

**Answer (09:41 UTC) [measured if not marked]**
1. **`ear` agrees with people for older kinds of synthetic voice, which are nearer to ours than neural voices [inferred].** English year 2012 (the time of statistical and joined voices; the systems have only letters; unknown to UTMOS22, closed until the end): rank correlation **0.98** over 10 systems, 95 % of the pairs right. Inside one system it also knows which sentences came out well (0.49 +- 0.05). For new neural voices it is no use (ttsds: +0.24 and -0.22).
2. **It hears a too smooth voice in made faults and punishes it at once**, in real speech and in ours. No part prefers smooth. Between systems of equal rating the picture is mixed: no bias in the open test; a small bias for smooth in the newer and not English groups (11 +- 4 points for 1 dB), the opposite in the old English years (-7 +- 3).
3. **No repair was better.** The best other weights: +0.07 +- 0.10 in the closed part, and much worse inside a system (0.08 against 0.31). By the rule **`ear` stays as it is**. `judge.py` = `ear` + a second opinion + the direct variation.
4. **The real limit is the size.** 1 MOS = 25 to 37 points. A difference under 10 points between two voices agrees with people in only 50 to 70 % of the pairs. So the refusal of `k9` (90 points) stands by itself. The HuBERT loss (-8) stands because judges of other families say the same. **The amounts of the numbers in `z0` cannot be chosen with `ear` alone:** the other families hear no difference there. A person must listen.

## 1. Material and the closed part (written 06:02 UTC, before any score)

- **Blizzard Challenge** 2008 to 2023 (https://huggingface.co/datasets/hewliyang/nisqa-blizzard-challenge-mos): systems of one year say the same sentences, listeners give 1 to 5 for naturalness. **ttsds** (https://huggingface.co/datasets/ttsds/listening_test, MIT): 20 neural systems, about 240 ratings each.
- For measurement only. The sound is not trained on, not in the repository, not published. Permission of each file: column 5 of `lists/*.json` (some files say "no" or "unknown" for commercial use).
- `choose.py`, seed 20261224: one task for each year (that with the most systems), 12 or 16 sentences that all systems of the task said, the same number from each kind of text. The rating of a system = the mean over ALL its rated files of the task.
- All judges get the same preparation: `../ear/scripts/norm.py` (16 kHz, 70 to 7200 Hz, level, noise floor), at most the first 10 s.

**Which ratings did the judges see in training?**

| judge | training ratings | source | not clean here |
|---|---|---|---|
| UTMOS22, DNSMOS Pro | BVCC: English main tasks of Blizzard **2008, 2009, 2010, 2011, 2013, 2016**, new listeners | Cooper and Yamagishi 2021, section 3, https://arxiv.org/abs/2105.02373 [read] | these six years |
| UTMOS22 | the strong model of the main track used only BVCC, the other track used Blizzard **2019** (Chinese) | Saeki et al. 2022, sections 3.2 and 4.1, https://arxiv.org/abs/2204.02152 [read]; it is not sure which of the two the open file is | 2019 in doubt |
| DistillMOS | VoiceMOS 2022, English AND Chinese (so 2019 too) | its README, https://github.com/microsoft/Distill-MOS [read] | six years and 2019 |
| DNSMOS | noisy real speech | `harness/mos.py` | none known |
| near6, near9, fault7 | no ratings | `../ear/` | none |

So clean for UTMOS22: 2012 (English), 2020 (Mandarin, Shanghainese), 2021 (Spanish), 2023 (French), ttsds (English). The memory in the task ("2017 and later") was right, but all those years are not English.

| group | language | systems | use |
|---|---|---|---|
| 2008, 2009, 2010, 2011, 2013, 2016 | English | 21, 18, 18, 13, 15, 17 | OPEN, not clean for UTMOS22: never used for its weight. **Correction of the check: the 2013 files are task EH2, which is not in BVCC, so 2013 is clean.** The tables and `DIRTY` in `ana.py` still count it as not clean |
| 2019 | Mandarin | 26 | OPEN, in doubt: only reported |
| 2020m, 2020s, ttsdsA (10 systems by lot) | Mandarin, Shanghainese, English | 17, 9, 10 | OPEN and clean |
| **2012, 2021, 2023, ttsdsB (the other 10)** | English, Spanish, French, English | 11, 13, 21, 10 | **CLOSED: scored one time, after the new judge is fixed** |

## 2. How good is `ear`? What is measured (written at the same time)

In each group, without the real speech (it is too easy; also reported with it): Spearman correlation of the system means with the ratings; share of system pairs in the right order, for pairs that differ by 0.25 or more in MOS; the same for pairs with both systems at 3.0 or less ("low half").
SE: bootstrap over systems (2,000 times), groups have equal weight. A part "helps" if `ear` without it is worse by more than 2 SE (paired bootstrap), "hurts" if better.
**Forecast [inferred]:** `ear` 0.75 +- 0.1 in the years that UTMOS22 saw, 0.6 +- 0.15 in the clean groups; UTMOS22 the best part in both; near6 and near9 weak (0.4 to 0.5), because joined recordings are made of real frames; fault7 0.5.

## 3. Does it prefer a smooth voice? Rules (written at the same time)

**Direct measure of variation** (`vary.py`, no transcript): World envelope in 24 mel bands, 0.1 to 7 kHz, voiced frames, frame level taken away.
`gv` = SD over the voiced frames of the file, mean of the bands, dB (this is the global variance; main measure). `mov` = size of the change in 20 ms, dB. `fine` = fine shape of the envelope over frequency (cepstrum 13 to 40), dB.

**a. Between systems** (all open groups, no real speech): `ear` = group + b x MOS + c x `gv`. c > 0: at equal rating by people, a voice that varies more gets a worse `ear`. Bootstrap over systems.
- "The judge prefers smooth voices": c > 0 by more than 2 SE. "It prefers varied voices": c < 0 by more than 2 SE. Else: not shown. The same for each part, UTMOS22 in clean and not clean groups apart, and for `mov` and `fine`.
**b. Made faults:** World copy; envelope of the voiced frames = mean of the file + k x (envelope - mean), k = 0.6, 0.8, 0.9, 1 (control), 1.1, 1.2, 1.4; the level of each frame is kept. Real speech (24 files, three voices of open years) and two middle systems of open years. Also over time only (smooth by 40, 80 ms) and over frequency only.
- "A part prefers smooth": its best value is at k < 1, and k = 0.8 or 0.9 is better than k = 1 by more than 2 paired SE. For real speech the right answer is k = 1.
**Forecast [inferred]:** a: `near6`, `near9` c > 0 (a mean over near real frames likes the middle), UTMOS22 about 0, `ear` c > 0 but under 2 SE. b: near6 and near9 best at 0.9, UTMOS22 at 1.0 to 1.1, `ear` at 0.9 to 1.0.

## 4. Repair: rules (written at the same time)

- Candidates, at most 5 free numbers: (1) other weights of the four parts, none negative; (2) without UTMOS22; (3) `ear` + one term for missing variation, max(0, usual value of real speech - `gv`); (4) = 1 + 3; (5) 1 with DNSMOS as a fifth part; (6) without near6 and near9.
- The weights of near6, near9, fault7 and the variation term are fitted on all open groups except 2019, the weight of UTMOS22 against the rest ONLY on 2020m, 2020s and ttsdsA. Choice: leave one group out, mean Spearman in the groups. The simplest candidate within 1 SE of the best is taken.
- **Closed test, one time.** The new judge replaces `ear` if its mean Spearman over the four closed groups is higher by more than 1 SE (paired bootstrap over systems), and it is not lower than `ear` by more than 0.05 in the mean of the two English groups, and it passes the attacks. A gain between 0 and 1 SE: keep `ear`, and use the new one as a second opinion.
- **Attacks** on the chosen judge with 24 of our own clips and real speech: noise at 20 dB, random level jumps, random jumps of the envelope, wrong order of phones (150 ms pieces mixed). None may make the score better by more than `ear` allows + 2 SE.
- Forecast [inferred]: other weights win by 0.03 to 0.05 in the open part and by less than 1 SE in the closed part. 35 % that the judge is replaced.

**Made more exact at 06:31 UTC, when only the scores of 2011 were known:**
- UTMOS22 looks too good in the six years of its training, so a comparison of candidates there would pay for UTMOS22. The CHOICE of the candidate thus uses the mean over the three clean open groups; the six years are reported next to it.
- One more candidate: (7) = 1 with DistillMOS as a fifth part; its weight, like that of UTMOS22, is fitted only on the clean groups (DistillMOS saw the same six years and 2019). DNSMOS saw none, so its weight is fitted on all.
- Fit: least squares of the ratings on the parts, each group with its own mean, equal weight for each group, no negative weight.
- Prepared sound: DNSMOS hears a short clip repeated to exactly one window (9.01 s); 2 of 226 files of ttsdsA could not be loaded.
- 07:14 UTC, after a look at 2009, 2011 and the clean open groups: "DNSMOS as a fifth part" (5) was meant as `dnsmos-ovrl`. The third output of DNSMOS, P.808, is better in these groups, so it is candidate (8). This is a choice from the open part; only the closed part can confirm it.
- 07:29 UTC, one more analysis, written before its result (`within.py`): **inside a system.** Our decisions are between two versions of ONE voice, not between companies. Each file has its own rating (about 10 to 20 people), and all systems of a year say the same sentences. So take away the mean of the system and the mean of the sentence from the rating, from each judge and from the variation; what is left is "this system said this sentence better than usual".
  Reported: correlation of the rest of each judge with the rest of the rating; and rating = a x judge + c x `gv`: c > 0 by 2 SE means that people like more variation than the judge does. SE: bootstrap over systems. Groups: open groups with ratings for each file (not 2016, not ttsds). Forecast: correlations 0.1 to 0.3 (the rating of one file is noisy), c about 0.

## 5. The challenger for the closed part (written 08:24 UTC, before a closed file was scored)

- Best in the clean open groups: (8), 0.60 against 0.48 of `ear` (+0.12 +- 0.10). "The simplest within 1 SE of the best" has two readings: with the SE of the best (0.16) `ear` itself is taken; with the SE of the paired difference (0.10) it is (8). The closed test needs a challenger, so it is **(8): 0.65 near9 + 0.35 fault7 + 0.90 x DNSMOS P.808** (points of the parts / 100; UTMOS22 and near6 got weight 0). The rule of section 4 stays.
- One more condition, because our decisions are inside one voice: the challenger must not be lower than `ear` in the correlation INSIDE a system (`within.py`, mean of 2012, 2021, 2023) by more than 1 SE. In the open part it is much lower there (0.07 to 0.32 against 0.37 to 0.51 in the six years, but UTMOS22 knows those years).
- Forecast [inferred]: rank +0.0 +- 0.1; inside a system lower than `ear`; 75 % that `ear` stays.

## 6. Result of the open part [measured; 130 systems without the real speech, 9 groups; all rows in `tables/between-open.txt`, `tables/within-open.txt`, `tables/size-open.txt`]

| | rank between systems: six years that UTMOS22 knows (96 systems) | clean groups (34 systems) | pairs in the right order, six years | low half, six years | inside a system, six years (944 files) | inside a system, clean, Chinese only (288 files) |
|---|---|---|---|---|---|---|
| **`ear`** | **0.88 +- 0.04** | **0.48 +- 0.17** | 95 +- 2 % | 94 +- 3 % | **0.40 +- 0.05** | 0.14 +- 0.07 |
| near6 | 0.19 +- 0.11 | 0.19 +- 0.21 | 60 | 61 | 0.33 +- 0.04 | 0.05 |
| near9 | 0.30 +- 0.10 | 0.33 +- 0.18 | 65 | 67 | 0.25 +- 0.04 | 0.00 |
| fault7 | 0.65 +- 0.08 | 0.43 +- 0.18 | 82 | 80 | 0.15 +- 0.04 | 0.06 |
| utmos | 0.88 +- 0.04 | 0.49 +- 0.17 | 94 | 91 | 0.37 +- 0.04 | 0.14 +- 0.07 |
| `ear` without utmos | 0.59 +- 0.09 | 0.46 +- 0.17 | 79 | 79 | | |
| DNSMOS P.808 | 0.60 +- 0.08 | 0.71 +- 0.13 | 77 | 77 | 0.07 | 0.14 +- 0.07 |
| DNSMOS Pro / DistillMOS (know the six years) | 0.56 / 0.83 | 0.33 / 0.46 | 77 / 90 | 76 / 83 | 0.07 / 0.20 | 0.07 / 0.14 |

- **`ear` orders systems as people do**, also in the low half. But the high value 0.88 is flattered: UTMOS22 learned from these years. Without UTMOS22 it is 0.59. In the clean groups all judges are at 0.2 to 0.7 with a large SE (few systems; ttsdsA has only 0.8 MOS between the best and the worst).
- **Which part helps?** Only UTMOS22 by more than 2 SE (six years: `ear` without it -0.29 +- 0.07; it had the advantage there). In the clean groups no part helps or hurts by more than 1 SE.
- **near6 and near9 are weak between companies but good inside one system** (0.33 and 0.25, no rating was ever used for them): they hear which sentence came out badly. This is nearer to our use. So there is no reason to remove them.
- **How large is a difference that people notice?** 1 point of MOS = 30 to 37 points of `ear` (x 100). Between two systems: difference in `ear` of 0 to 10 points: people agree in 66 % (six years) and about half (clean) of the pairs; 10 to 20 points: 80 % and 68 %; over 20: 94 % or more and 73 %. This is between different voices; for two versions of one voice it is not tested.
- 2019 was not scored (in doubt, only for a report, and the machine was full). This is a change of the plan in section 1.

## 7. Does it prefer a smooth voice? Not in made faults; between systems the result is mixed

**a. Between systems, rule of section 3** [measured, 130 systems]: at equal rating, 1 dB more `gv` changes `ear` by **+1.5 +- 5.2 points: not shown**. Six years -7.8 +- 3.9, clean +23 +- 12: the two sets do not agree, neither is over 2 SE. UTMOS22: -27 +- 14 and +52 +- 29.
- **After the closed part was open** (an addition, not in the rule): all seven groups that are clean for UTMOS22 together (86 systems, most neural and not English) **+10.8 +- 3.8** for 1 dB `gv`, +24 +- 6 for 1 dB `mov`; the seven English groups with old systems (106) -7.2 +- 2.9; 2012 alone -2 +- 10. So a bias for smooth voices exists for some kinds of voice, with the opposite sign for others. We do not know to which kind our voice belongs [inferred: more to the old ones].
- One preference is in nearly all groups: **near6 and near9 punish quick movement of the envelope** (`mov`): +15 +- 2 and +14 +- 2 points for 1 dB more, at equal rating. In the whole `ear` this is +8 +- 4.
- Inside a system: at equal rating 1 dB more `gv` is **2.7 +- 0.9 points BETTER** for `ear`. People do not reward or punish `gv` more than `ear` does (-0.01 +- 0.04 MOS for 1 dB).

**b. Made faults** [measured, change of `ear` x 100 against the World copy, paired; `tables/dose.txt`, `tables/dose-ours.txt`]

| envelope of voiced frames | real speech (n = 24) | system B of 2011 (12) | system C of 2011 (12) | **our man `g0` from text (12)** | UTMOS22 part, real |
|---|---|---|---|---|---|
| variation x 0.6 | +61 +- 3 | +42 +- 3 | +47 +- 3 | +77 +- 4 | +207 |
| x 0.8 | +16 +- 1 | +12 +- 1 | +14 +- 1 | +23 +- 2 | +56 |
| x 0.9 | +5.3 +- 0.5 | +3.9 +- 0.4 | +4.8 +- 0.5 | +7.9 +- 1.1 | +20 |
| x 1.1 | -1.5 +- 0.4 | -1.1 +- 0.3 | -1.9 +- 0.3 | **-4.8 +- 1.0** | -8 |
| x 1.2 | -0.3 +- 0.8 | 0.0 +- 0.4 | -1.6 +- 0.5 | **-6.2 +- 1.3** | -8 |
| x 1.4 | +7.9 +- 1.9 | +7.7 +- 0.7 | +4.5 +- 1.0 | -2.1 +- 2.0 | +11 |
| only the slow part x 0.8 / x 1.2 | +8.4 / -0.8 | +6.9 / -1.8 | +7.0 / -0.9 | +12.3 / -4.2 | +27 / -6 |
| smooth over 40 / 80 ms | +46 / +130 | +42 / +118 | +40 / +121 | +38 / +119 | +141 |
| smooth over frequency (cepstrum to 20) | +99 | +53 | +43 | +107 | +330 |

- **By the rule no part prefers smooth: none has its best value under x 1.** The best value of `ear` for real speech is at x 1.1, a little MORE varied than the person; UTMOS22 pulls most. near6 and near9 hardly hear a change of 10 to 20 %; fault7 is right at x 1.
- This agrees with the old work on statistical voices: the paper of Toda and Tokuda (2007, https://doi.org/10.1093/ietisy/e90-d.5.816 [only the abstract and search summaries read]) says that a too smooth path of the parameters sounds muffled, and it repairs the global variance.
- In this table our man gains 5 to 6 points from more variation. **That is an effect of World and not of our voice** (World alone costs it +34 points). With a moving filter and no World (`expand.py`, 20 texts, `tables/expand.txt`): x 0.8 +10.0 +- 0.7, x 0.9 +3.1 +- 0.3, x 1.1 **-0.5 +- 0.3**, x 1.2 +1.0 +- 0.5, x 1.4 +7.1 +- 1.1. So for `ear` our voice has the correct total variation, and smoother is worse. My forecast (2 to 5 better) was wrong.
- My forecast (near6, near9 and `ear` best at 0.9) was wrong.

**So why does `ear` say worse to the TRUE numbers of the recording?** Not because it likes smooth sound: a real person with less variation is punished at once. The numbers bring variation that is not only "more of the same". With them near6, near9, fault7 and UTMOS22 all go up a little (section 10), while DNSMOS, DNSMOS Pro and DistillMOS see no difference. Inferred: the network makes the differences with small faults. Who is right for this pair, only people can say.
**Limit:** `gv` is the spread over all voiced frames. The fault of `g4man` is the spread between phones of ONE kind; without a transcript this could not be measured on the rated systems. In (b) both spreads change together.

## 8. Attacks [measured, `tables/attacks.txt`; 24 clips of ours, 12 real]
Noise at 20 dB +46 and +51 points, level jumps +59 and +43, random shapes of the spectrum +50 and +33, pieces in wrong order +165 and +190: all make `ear` much worse. **No cheat works**, also not for DNSMOS P.808. DNSMOS Pro likes any growth of the envelope (x 1.4: -36 to -59): do not use it for questions of variation.

**Extra test, written 09:12 UTC before its result (`expand.py`):** the same change on `g0` (20 texts) with a moving filter, so without World in the sound (World costs our voice +34 +- 4 points, n = 7). Forecast [inferred]: x 1.1 and 1.2 are 2 to 5 points better. It is only a report about the judge, not a proposal for the page.

Result of the extra test: in section 7b.

## 9. The closed test, one time (09:36 UTC) [measured; 52 systems, `tables/closed.txt`]

| rank between systems | 2012 English | 2021 Spanish | 2023 French | ttsdsB English | mean | minus `ear` |
|---|---|---|---|---|---|---|
| **`ear`** | **0.98** | **0.92** | **0.70** | -0.22 | 0.59 +- 0.11 | |
| challenger (8) | 0.88 | 0.90 | 0.61 | 0.25 | 0.66 +- 0.11 | **+0.07 +- 0.10** |
| utmos alone | 0.87 | 0.92 | 0.69 | -0.07 | 0.60 | +0.01 +- 0.06 |
| `ear` without utmos | 0.95 | 0.80 | 0.55 | -0.01 | 0.57 | -0.02 +- 0.11 |
| fault7 / near9 / near6 | 0.92 / 0.78 / 0.66 | 0.83 / 0.29 / 0.12 | 0.55 / 0.56 / 0.42 | 0.01 / 0.07 / -0.08 | 0.58 / 0.43 / 0.28 | -0.02 / -0.17 / -0.31 |
| DNSMOS P.808 / DistillMOS | 0.49 / 0.87 | 0.78 / 0.91 | 0.37 / 0.43 | 0.43 / -0.01 | 0.52 / 0.55 | |

- **Decision by the rule: keep `ear`.** The gain of the challenger is under 1 SE, and it comes only from ttsdsB. It also fails the condition "not worse inside a system": 0.08 +- 0.04 against **0.31 +- 0.04** of `ear` (2012: 0.33 against 0.49; -0.23 +- 0.05).
- Low half (both 3.0 or less): `ear` 77 +- 12 % of the pairs, 2012 89 %.
- UTMOS22 on speech that it never saw: 0.87, 0.92, 0.69. So its quality in the six years was not only memory. But it is not better than fault7 in 2012, and `ear` without it still has 0.95 there. In 2012 the mean of four is better than each part. **There is no sign that UTMOS22 has too much weight** between systems or inside a system (`ear` without it: 0.16 against 0.31 inside, -0.16 +- 0.04).
- ttsds: 20 neural systems with ratings from 2.0 to 3.4, copies of noisy, old and child voices. No judge orders both halves well except DNSMOS P.808 (0.64, 0.43).
- My forecast (`ear` stays; rank +0.0 +- 0.1) was right.

| difference in `ear` between two systems | 2012, 2021, 2023: people agree | difference in MOS |
|---|---|---|
| 0 to 5 points | 50 +- 14 % | 0.08 |
| 5 to 10 | 62 +- 12 % | 0.32 |
| 10 to 20 | 81 +- 8 % | 0.43 |
| 20 to 40 | 89 +- 5 % | 0.82 |
| over 40 | 98 +- 3 % | 1.40 |

## 10. The decisions of the last days [measured, paired, one render for each text, reference without `bdl`; + = worse; all columns in `tables/own.txt`]

| comparison | n | `ear` | challenger (8) | DNSMOS P.808 x 100 | DistillMOS x 100 | `gv` / `mov`, dB | what follows |
|---|---|---|---|---|---|---|---|
| `h1` - live voice (HuBERT loss, from text) | 40 | **-7.7 +- 1.1** | -7.8 +- 1.9 | -4.0 +- 1.7 | -13 +- 2 | +0.20 / +0.32 | **stands.** Three judges of other families agree (DNSMOS overall: no difference), and it varies MORE, so a bias for smooth cannot explain it. Expect about 0.1 MOS (corrected after the check: the test with two versions of one voice; it was 0.2 to 0.3 here) |
| `g0` - `h0` (breath) | 40 | +0.4 +- 0.6 | +0.4 | +0.2 | -8 +- 2 | +0.05 / -0.05 | stands (no loss) |
| `z0` amount 0 - `g0` ("usual") | 40 | **-5.8 +- 0.7** | -6.2 +- 2.3 | -1.8 +- 2.5 | -2.7 +- 1.5 | -0.04 / +0.04 | **probably right, but small.** DNSMOS overall -5.0 +- 2.1 and Pro -7.9 +- 2.3 agree; the size is where people agree in 50 to 70 % of the pairs. See below |
| amount 0.5 / 0.7 / 1 - `g0` | 40 | -3.0 / -0.2 / +5.3 | -5.1 / -1.3 / +2.2 | -3.5 / -2.0 / -2.7 (+- 3) | -1 / -1 / 0 | +0.06 / +0.04 / +0.06 | **"full numbers are worse" is the opinion of the WavLM and UTMOS22 family only.** Not decided |
| `z0` true - usual numbers, recorded times | 20 | +5.7 +- 1.6 | +6.7 +- 1.6 | +2.6 +- 1.3 | +0.2 +- 2.6 | +0.14 / -0.06 | not decided |
| `k8` - control (recorded times) | 20 | -4.4 +- 1.6 | -10.9 +- 4.2 | -12.6 +- 3.8 | +7 +- 4 | -0.15 / -0.24 | probably right, but only UTMOS22 (-22) carries it; near6 +6, DNSMOS overall +5 +- 3 and Pro +17 +- 7 disagree. The gain from text (T20) was not scored again |
| `k9` - `k8` | 20 | +90 +- 5 | +48 +- 4 | +2 +- 4 | +38 +- 6 | +0.20 / +0.35 | **refusal stands** (size) |
| `k4` - `k2` | 20 | +11 +- 1 | +11 +- 3 | +8 +- 2 | +5 +- 5 | 0 / +0.15 | refusal stands |
| fit of the source / the mouth - `w574` | 10 | +23 +- 3 / +17 +- 3 | 0 +- 4 / +19 +- 4 | -6 +- 4 / +11 +- 5 | -7 / -11 | | source: only UTMOS22 and fault7 say worse, open. Mouth: near6 and P.808 also say worse |

**Would a change of the judge change a decision?** No: the judge does not change, and the challenger has the same sign in each decision. What changes is the trust. Open again: the amount of the numbers in `z0` (0 against 0.5 to 1; true against usual) and the fit of the source; "usual" against `g0` needs an ear before it goes live. A possible bias has nearly the size of these results: if the spread between phones of one kind counts like `gv` in the new voices (11 points for 1 dB), the 0.36 dB less of "usual" is worth about 4 of its 6 points [inferred].

## 11. How to use it, and what not

    nice -n 10 python3 judge.py <folder> [--against <control folder>] [--ref nobdl] --json out.json      # the same call and the same `ear` as ../ear/ear.py

**Use it for** versions of our own voice, paired, same texts; faults; speech from a statistical or joined system.
**Do not use it for** (or only with people):
1. a choice between two versions that differ by less than about 10 points: call it a hint (about 0.1 MOS), also when the paired SE is small, and let a person decide. 10 to 20 points: probable. 20 or more: safe. The SE says that the judge is sure, not that people hear it. (Corrected after the check: the same sign from `p808` or DNSMOS overall does NOT make a small difference safe. Look also at the column `noUT`, the mean without UTMOS22: if it is zero or has the other sign, only UTMOS22 speaks);
2. how much natural variation a voice must have, if the spread changes in the other direction than `ear`;
3. good neural voices against each other (ttsds), and voices from noisy, old or child recordings;
4. words, speech melody (it does not hear a monotone voice, `../../controller-20261223/measure2/`), likeness to a person;
5. a comparison between languages, or between sound that went through World and sound that did not (+34 points for our voice);
6. as a training goal (see `../ear/`). DNSMOS Pro must not decide on variation at all: it likes any growth.

**Limits.** 10 to 21 systems in each group, so an SE of 0.1 to 0.2 for one group; one clean English year with old systems. No rated pair is "two versions of one voice". Spread between phones of one kind was not measured on rated speech. The six open English years are known to UTMOS22. 2019 not used. The 10 s limit cut a few files. No person has listened here.
**What would settle it:** 20 texts x 3 pairs (`g0` against `z0` 0; `z0` 0 against 1; live against `h1`), heard by a few people.
Files: `lists/` chosen files and public ratings, `scores/` all values, `tables/` all tables. The rated sound was deleted after the work.
