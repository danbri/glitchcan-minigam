# Speaking rate of the live man voice, 2026-12-22

Question: does the live man voice (joint step, `comboP`, commit d9f3f98c4) keep its words and its naturalness at 1.1 and 1.2 times its rate?

- Settings: `spec.json` (`live`, `live11`, `live12`; only `RATE_KNOBS.rate` differs). 60 sentences (`check`), seeds 7 and 8, four recognisers (clean and
  telephone) and UTMOS22. Run: `run.sh`. These sentences are for a screen, not for a final test.
- Rule, written before the run: a faster rate goes to a final test only if the four-judge mean gains more than 1.645 SE, or if UTMOS22 gains more than
  0.03 and the four-judge mean is not worse by more than 1 SE. Else the rate stays.
- The earlier test on the old man voice (research/release3-20261221): 1.1 = +1.1 +- 0.8 points without the repairs, -1.7 +- 0.9 with the repairs
  (two recognisers, one seed).

Result: not yet run to the end.
