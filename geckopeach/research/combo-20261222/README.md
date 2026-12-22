# Combined setting of the man voice: repairs and joint step (2026-12-22)

- `spec.json`: base (present voice), GC (release and tongue repair, research/release3-20261221), joint (359 values,
  research/loss-20261221), combo (joint, with the GC factors applied on top; not tuned together).
- `rows-search2.jsonl.gz`: first test, 60 sentences (set search2), w2v2 loss and UTMOS22: base 796 (loss x1000); GC -214 +- 27,
  joint -183 +- 29, combo -318 +- 34; UTMOS22 +0.059, +0.140, +0.172 +- 0.016.
- `sentences.json`: Harvard lists 46-55, not used before. Fixed with spec.json BEFORE the confirm run (this commit).
  Primary question: combo against base, four judges, clean and telephone, no cell worse by 2 SE.
- `run-h46.py`: runs and tabulates the confirm.
- `comboP` (added 2026-12-22 03:47 UTC, before any result of the confirm run was read): combo without its 9 ACOUSTIC values. Those
  values narrow the formants (median B1 90 to 56 Hz, B2 104 to 72; bdl's B2 is 150 Hz), which UTMOS22 likes and real speech
  does not have (docs/geckopeach-loss-20261221.md, section 5). comboP is the candidate for the voice if it passes the same rule.
  One of the 100 sentences ("The price is fair for a good antique clock.") was in the repository before.

## Change of the plan, 2026-12-22 04:16 UTC, before I read any score of combo, comboP or GC on these sentences

After the adversarial check of all results (docs/geckopeach-way-forward-20261221.md):
- The run of `combo` (with the narrow formants) was stopped: it is not a candidate. The checking agent had seen a part of its
  scores (44 sentences, two judges) and wrote them in its report; they were good. They do not change this plan.
- `GC` runs on the same 100 sentences. GC has 11 values with a physical meaning, comboP has 355 values fitted to recognisers.
- Rule: comboP becomes the man voice only if its four-judge mean is better than GC by more than 1.645 SE AND the mean over the
  clean cells is not worse than GC. Otherwise GC alone. UTMOS22 counts only for a difference over 0.03. Clean and telephone are
  reported separately.

## Result, 2026-12-22 04:53 UTC: comboP passes the rule and is the man voice

100 sentences, four judges (Parakeet, Whisper small.en, Moonshine base, HuBERT large), one noise seed; `decide.py`, `rows-h46.jsonl.gz`.
Word errors in %, change in points with the paired bootstrap SE:

| | old voice | GC | comboP | comboP - GC | comboP - old voice |
|---|---|---|---|---|---|
| clean and telephone | 16.0 | 12.5 | 9.3 | -3.22 +- 0.58 | -6.70 +- 0.76 |
| clean | 13.8 | 11.5 | 8.3 | -3.24 +- 0.58 | -5.51 +- 0.84 |
| telephone | 18.3 | 13.6 | 10.4 | -3.21 +- 0.74 | -7.90 +- 0.94 |
| three judges that did not guide the fit | | | | -3.11 +- 0.64 | -6.13 +- 0.82 |
| UTMOS22 | 3.640 | 3.701 | 3.806 | +0.105 +- 0.012 | +0.167 +- 0.014 |

All 8 judge cells are better than GC and than the old voice. Limits: one noise seed, machine judges only, UTMOS22 was one of the
targets of the fit, one voice. Harvard lists 46-55 are now used.

`bake.mjs` makes src/voice-man.js from spec.json. The renders of the voice are equal to the judged ones, sample for sample (8 sentences).
