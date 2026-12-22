# Speaking rate of the live man voice, 2026-12-22

Question: does the live man voice (joint step, `comboP`, commit d9f3f98c4) keep its words and its naturalness at 1.1 and 1.2 times its rate?

- Settings: `spec.json` (`live`, `live11`, `live12`; only `RATE_KNOBS.rate` differs). 60 sentences (`check`), seeds 7 and 8, four recognisers (clean and
  telephone) and UTMOS22. Run: `run.sh`. These sentences are for a screen, not for a final test.
- Rule, written before the run: a faster rate goes to a final test only if the four-judge mean gains more than 1.645 SE, or if UTMOS22 gains more than
  0.03 and the four-judge mean is not worse by more than 1 SE. Else the rate stays.
- The earlier test on the old man voice (research/release3-20261221): 1.1 = +1.1 +- 0.8 points without the repairs, -1.7 +- 0.9 with the repairs
  (two recognisers, one seed).

## Result (60 sentences, 2 seeds; difference from the live rate; `table.txt`, `rows.jsonl.gz`)

| rate | word errors, four recognisers (level 11.3 %) | UTMOS22 (level 3.770) | verdict by the rule |
|---|---|---|---|
| 1.1 | +0.32 +- 0.50 points | +0.034 +- 0.011 | passes the screen, by the UTMOS22 part of the rule |
| 1.2 | **+1.64 +- 0.62 points** | +0.030 +- 0.012 | fails |

- At 1.1 no single recogniser changes by more than 1.7 SE (Whisper in clean speech is the worst, +1.3 +- 0.8).
- At 1.2 Whisper in clean speech (+4.3 +- 1.5) and Moonshine through the telephone (+3.3 +- 1.6) lose the most.
- The UTMOS22 gain at 1.1 is only just above the limit of 0.03, and no person has judged it. The live voice is NOT changed. The rate 1.1 goes into the
  second round of the man voice (docs/geckopeach-way-forward-20261221.md, section 6) and is tested there on unused sentences.
