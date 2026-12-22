# Own values for the woman, boy and girl (2026-12-22)

Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-voices-20261222.md

| file | contents |
|---|---|
| `repairs.json` | the repair (G) of each voice, from research/release3-20261221/specs/final-voices.json |
| `transfer-<voice>.json`, `-table.json` | settings and results of the transfer test (105 screen sentences) |
| `start-<voice>.json` | start of the design: G plus the transferred step of the man |
| `design-<voice>.json.gz` | knobs, steps, word map of the random design; `pairs.jsonl.gz`, `cache.jsonl.gz`: scores (364 of 5760 design renders are lost; the 78 lost confirm clips were judged again) |
| `dir-<voice>-0.05.json`, `map-<voice>.json` | the direction (in steps) and the slopes |
| `line-<voice>.json`, `-table.json` | line search (84 other screen sentences) |
| `sentences.json` | Harvard lists 56-62, the confirm set (used once, here) |
| `confirm-<voice>.json`, `decide.json` | the three settings of the confirm run and the result |
| `clips/` | first six sentences of the confirm set, seed 7: old = voice of 2026-12-21, before = G, after = the new voice |
| `scripts/` | common.py (sets, transfer), evalset.py, report.py, doctables.py, vdesign.py, wordmap.mjs, pool.py, vstep.py, constrain.mjs, crest.py, decide.py, samebytes.py, page.cjs, clips.py |

All scripts use the render worker and the cached runner of research/loss-20261221/scripts. LOSS_WORK is the work folder.

## Confirm step: fixed BEFORE the run (each voice's setting is committed before its first clip)

- Sentences: Harvard lists 56-62 (70), not used before in this repository. Noise seeds 7 and 8. Lists 63-72 stay reserved.
- Settings: `base` (voice of 2026-12-21), `G` (its repair), `new` (the scale of the line search with the lowest fit loss, crest factor under 19 dB).
  Added at 11:06 UTC, before any confirm clip of the woman or the girl and before any confirm score was read: when two scales are equal
  within 1 SE, the smaller step is used. Girl: 0.2 (fit loss -67 +- 15) and not 0.35 (-70 +- 18; UTMOS22 and word errors better at 0.2). Woman 0.35, boy 0.2.
- Judges: parakeet-tdt, whisper-small, moonshine-base, hubert-large; clean and telephone; UTMOS22. hubert-large was used in the line
  search and for the start point, the other three were not used at all.
- Rule for each voice: `new` is adopted only if its four-judge mean (clean and telephone) is better than `G` by more than 1.645 SE AND
  its clean mean is not worse than `G`. Else the voice keeps G as the release work decides. One run, no other setting.
- Change at 11:12 UTC, before any confirm score was read: tools/check.mjs has a limit of 15 % for the distance between a tuned vowel shape
  and the measured vowel, and OW (all three voices) and IY (boy, girl) were over it (up to 21 %). `scripts/constrain.mjs` makes the offsets of
  such a vowel smaller by one factor (largest move 14.5 %). The boy's run had started (14 finished sentences) with the unconstrained setting; it was
  stopped, its scores were not read, and "new" starts again with the constrained setting. The base and G clips stay valid.

## Result, 2026-12-22 13:29 UTC: all three voices pass (`decide.json`)

G to new, four judges, clean and telephone: woman 16.3 to 11.7 % (-4.62 +- 0.82), boy 20.8 to 15.4 % (-5.40 +- 0.91), girl 23.9 to 16.3 % (-7.62 +- 1.05).
Clean: -4.42 +- 0.83, -4.59 +- 1.01, -4.68 +- 1.09. For the girl the decision script also ran once when 68 of the 70 sentences were complete; it refuses an
incomplete run. The setting and the rule did not change.
