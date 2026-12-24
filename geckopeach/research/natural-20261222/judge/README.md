# Does the judge agree with people? (started 2026-12-24, 05:59 UTC)

Branch `wip/geckopeach-judge` (from `master`). `ear` x 100: 0 = real speech, 100 = our old live voices, lower is better: the mean of near6, near9 (WavLM), fault7 (WavLM) and utmos (UTMOS22). Program: `../ear/ear.py`.
All choices of the last two days use it, and it was never tested against ratings by people. Here are ratings. No person has listened for this record.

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
| 2008, 2009, 2010, 2011, 2013, 2016 | English | 21, 18, 18, 13, 15, 17 | OPEN, not clean for UTMOS22: never used for its weight |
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
- 2019 was not scored (in doubt, and only for report).

## 7. Does it prefer a smooth voice? NO, in the sense of total variation of the envelope

**a. Between systems, rule of section 3** [measured, 130 systems]: at equal rating, 1 dB more `gv` changes `ear` by **+1.5 +- 5.2 points: not shown**. Six years -7.8 +- 3.9, clean +23 +- 12: the two sets do not agree, neither is over 2 SE. UTMOS22: -27 +- 14 and +52 +- 29.
- One real preference: **near6 and near9 punish quick movement of the envelope** (`mov`): +15 +- 2 and +14 +- 2 points for 1 dB more, at equal rating. In the whole `ear` this is +8 +- 4.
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
- **`ear` hears that OUR voice is too smooth:** more variation of what it already does (x 1.1 to 1.2) is 5 to 6 points better; for the real man only 0 to 1.5. DNSMOS agrees (-6.3 +- 1.9 at x 1.2), DistillMOS too. It is a small, cheap thing to try in the engine. Not tested there: this went through World, which itself costs our voice about 30 points.
- My forecast (near6, near9 and `ear` best at 0.9) was wrong.

**So why does `ear` say worse to the TRUE numbers of the recording?** Not because it likes smooth sound: a real person with less variation is punished at once. The numbers bring variation that is not only "more of the same". With them near6, near9, fault7 and UTMOS22 all go up a little (section 9), while DNSMOS, DNSMOS Pro and DistillMOS see no difference. Inferred: the network makes the differences with small faults. Who is right for this pair, only people can say.
**Limit:** `gv` is the spread over all voiced frames. The fault of `g4man` is the spread between phones of ONE kind; without a transcript this could not be measured on the rated systems. In (b) both spreads change together.

## 8. Attacks [measured, `tables/attacks.txt`; 24 clips of ours, 12 real]
Noise at 20 dB +46 and +51 points, level jumps +59 and +43, random shapes of the spectrum +50 and +33, pieces in wrong order +165 and +190: all make `ear` much worse. **No cheat works**, also not for DNSMOS P.808. DNSMOS Pro likes any growth of the envelope (x 1.4: -36 to -59): do not use it for questions of variation.

**Extra test, written 09:12 UTC before its result (`expand.py`):** the same change on `g0` (20 texts) with a moving filter, so without World in the sound (World costs our voice +34 +- 4 points, n = 7). Forecast [inferred]: x 1.1 and 1.2 are 2 to 5 points better. It is only a report about the judge, not a proposal for the page.
