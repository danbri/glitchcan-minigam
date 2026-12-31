# Independent check of the woman's correction and of the man's sharper pulses (started 31 December 2026, 02:15 UTC)

By an assistant that did not write the two works. Marks: M measured, R read, I inferred, N not tested. **No person has judged these sounds. Only the owner's ear decides; a computer score never proves a good voice.** I had read both records with all their numbers before I wrote this. Sections 1 to 5 were written and pushed before any score of this check.

- Work W, the woman: [README.md](README.md). It says: **no**, share 0.324 of a small loss, the rule asks for 0.333. From text UTMOS22 +0.016, NISQA +0.127.
- Work H, the other half of the man's loss: [README.md](../correction-other-half-20261230/README.md). It says: **yes**, 0.84 inside the engine against 0.59 with today's correction; from text 0.63 against 0.39; wrong words in noise 26 % against 37 %.

## 1. Question
Are the two answers true for sentences that nobody used? Or do they come from the test, from the judges, from a simple change of the sound, or do they hide a new fault?

## 2. Seen by reading and by comparing files, before any score
- This branch is a merge of the two branches. `correction.js` and `new-voice.js` had conflicts, because both works added named corrections in different ways. I kept one way (`correct: 'sharp'`, `correct: 'woman'`). A test must show that both voices still give the samples of their own branch.
- Both networks and both frozen forms are older than the test sounds (M, times of the files; R, commits).
- H had time for many looks at the 23 choice sentences: amount, pulses, noise, phases, three networks (R). The test sentences were new.
- H used the noises 1 and 2 of the engine also in the learning, W the noise 1. I use the noises **5 to 8**.
- **A weak point of H (R):** nearly the whole step from today to `sharp` is in NISQA. The record itself shows that NISQA goes over the teacher when all noise is taken away, and that the new balance without new learning moves NISQA by +0.50 and UTMOS22 by +0.04. So a large part of the step can be NISQA's taste for sound without noise.
- **A gap of H (R):** no program compared `sharp` with the ten ARCTIC readers. The limit of 0.35 is for each person of a page.
- **A gap of W (R):** no table compares the corrected woman, or the plain woman, with `woman9` **from text**. `woman9` is the woman that people hear today.

## 3. Tests
16 new sentences, `data/check/texts-new.json` (`c01` to `c16`), written before any score. Not one of them is in a file of `geckopeach/` or `docs/`, and they share no group of four words with a sentence of the learning, the choice or the tests (program: `scripts/check/overlap.py`). Four noises (5 to 8), the common preparation (`ear/scripts/norm.py`) for all. "Share" = part of the loss (teacher minus plain) that comes back, mean of UTMOS22 and NISQA.

**A. True picture and times, inside the engine.** Man: teacher, plain, today, `sharp`. Woman: teacher, plain (`body`), 33 sections plain, frozen form. Her loss is small, so for her also the 24 old test sentences again with the new noises: 40 sentences together.

**B. Is it a simple change?** Man:
- `colour`: today through one filter for each sentence, so that its mean spectrum is that of `sharp`. Nothing moves.
- `still`: the sharp closing and the balance of pulses and noise, but no network (amount 0).
- `oldnet`: today's network with the closing and the balance of `sharp`.
- `flat`: each pulse gets the mean correction of its sentence, with closing and balance (Python). `later`: 100 ms too late.
- `nonoise`: `sharp` with 30 dB less noise in voiced sounds over 1 kHz. It must sound like a buzz (I). If NISQA goes up again, NISQA cannot judge this step.
Woman: `colour` of the same kind.

**C. Other judges.** SCOREQ and DistillMOS (no choice used them), DNSMOS P.808; UTMOS22 and NISQA with only 300 to 3,400 Hz and with a floor at -35 dB in place of -45 dB.

**D. From plain text,** through the audio thread at 48 kHz: man plain, today, `sharp`; woman `body`, 33 sections plain, frozen, `woman9`. Kokoro says the same texts.

**E. New faults.** Wrong words of Whisper small.en, clear and in noise at 0 dB (three noises of the engine, two noises for each). Whistling tones, clicks, jumps over 7 kHz, level over 7.3 kHz at 48 kHz, where no judge hears. Depth between the harmonics at 2.5 to 7 kHz against the teacher: too much is a buzz. Likeness to the ten ARCTIC readers in three models.

**F. Files and page.** Clips `k1` to `k3` of both works made again from the committed code. JavaScript against Python. The merged engine against the two branches and against people-live-13 (sha256). The page of `page2.sh`: start, Stop, first sound, odd texts, other rates. Cost. The page of the woman (`page.sh`) was never run: I try it one time.

**G. A look ahead, not a part of the verdict:** the woman with the sharp closing and less noise, without new learning.

## 4. Rules (I keep them)
**H, the man**
1. The answer holds if A gives `sharp` at least 0.15 more than today and D gives at least 0.10 more, each over 2 SE, and UTMOS22 is not lower by more than 1 SE.
2. The step is a **simple change** if `colour`, `still` or `oldnet` gives half or more of the step from today to `sharp`, with UTMOS22 not lower than today.
3. The step is **only NISQA's taste** if UTMOS22 is not up by 2 SE, and two or more of SCOREQ, DistillMOS and DNSMOS P.808 are not up by 2 SE. If `nonoise` makes NISQA go up over `sharp`, I do not count NISQA for this step at all and say what the others give.
4. New faults count: clicks over 0.1 each second, two times as many tones as today, more than 2 points more wrong words in noise, likeness over 0.35 to a reader.

**W, the woman**
5. The answer "no" is **confirmed** if her share on the 40 sentences is under 1/3, or if the lower end of its range (16 %) is under 1/6: then nobody can call it a clear part. It is **wrong** if the share is 0.45 or more and the lower end is over 1/3.
6. "From text it does not lose" holds if neither model is lower by 2 SE and wrong words in noise are not over 2 points more.
7. The same rules for new faults as for the man.

## 5. Forecasts (I, before any score)
| | forecast |
|---|---|
| A, man: today / `sharp` | 0.57 / 0.78; UTMOS22 of the step +0.01, NISQA +0.18 |
| B: `colour` / `still` / `oldnet` | step of 0 / share 0.35 / share 0.68 with less UTMOS22 than today |
| B: `nonoise` | NISQA higher than `sharp` by 0.05, UTMOS22 lower by 0.05 |
| C: SCOREQ, DistillMOS for the step | both up by 0.05, both near to or over the teacher |
| D, man: today / `sharp` | 0.40 / 0.60 |
| E, man: wrong words in noise, plain / today / `sharp` | 31 % / 34 % / 29 % |
| E, man: likeness to the nearest reader | 0.35, at the limit |
| A, woman: share, 40 sentences | 0.28 (0.18 to 0.38) |
| D, woman: frozen against `body` | UTMOS22 +0.01, NISQA +0.09 |
| D, woman: `body` against `woman9` | UTMOS22 +0.12, NISQA +0.05: the plain woman is better for the judges than the woman of today |
| E, woman: wrong words in noise | +2 points |
| F | equal; the page works; the woman's page needs a small repair |

## 6. Log
