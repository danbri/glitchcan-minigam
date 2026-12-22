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
