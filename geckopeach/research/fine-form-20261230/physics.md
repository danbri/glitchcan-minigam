# Repair of the fine form with physics, no training (started 30 December 2026, 11:20 UTC)

Branch `wip/geckospeach-fine-physics`, from `wip/geckospeach-fine`. The diagnosis is in [README.md](README.md). Marks: M measured, R read, I inferred, N not tested.
**No person has judged this. A computer score never proves a good voice.** Sections 1 to 5 were written and pushed before any number of this work.

## 1. What the records say about a repair by rule (R)
- `README.md`: the irregular part belongs to its pulse. Changes of the correct size but by chance cost as much as our whole source.
- `../where-lost-20261230/README.md`, sections 16, 17 and 22: the lost form changes with the pulses **and follows the speech**. Changes of the harmonics by chance make UTMOS22 fall by up to 1.3. `folds8` (changes by chance) costs 0.15 in UTMOS22. That record says: a rule cannot repair it.
- So chance alone is the wrong start. The first part of this repair has **no chance**: it is a coupling that the engine does not have, and its effect depends on the pitch, the vowel and the loudness of each moment.

## 2. The parts of the repair (option `fine` of a person, off by default)
**A. The gap between the folds is a door between two tubes (no chance).** Today the folds send 90 % of each wave back, always. In a person the folds are open for about half of each period; then the wave of the mouth goes through the gap into the windpipe. The model (I, usual acoustics; numbers from the books, not from a fit):
- Tube of the mouth over the folds: resistance Zt = 40 / (area of the first slice, cm2). Windpipe: 2.5 cm2, so Zs = 16; length L about 14 cm to 18 cm, its lower end sends back a part of the wave with the opposite sign. Gap with the area a (cm2): Rg = 4.3 / a (density of air x speed of the jet at 8 cm of water).
- The part of the flow that the wave takes away: h(t) = 2 Zt / (Zt + Zs + Rg). It is 0 when the folds are closed.
- The tube carries the change of the pressure. So the wave that is taken away is the change of h x (sum of the wave), not h x (wave). It has one more term: when the gap shuts, the pressure of that moment gives an extra kick. This kick depends on the place of the resonance in the period. So each pulse gets another strength and form when the pitch or the vowel moves, without chance.
- Result to expect: resonances that lose their energy while the folds are open, weak resonances of the windpipe, and changes that follow the speech.
**B. The breath follows the gap.** Today it has a measured mean form (strongest at the closing) that is the same in each period. New: its strength follows the size of the gap of this period, and a part of it is in the open part of the period.
**C. Small linked changes from pulse to pulse, with chance from the text.** One chance for the tension (period), one for the gap (how far the folds close). A pulse with a larger gap is weaker, has a softer closing (slacker, less corner) and more breath. The size of the changes follows the loudness as in 72 readers: factor 8 to 9 from the loud to the weak voice, more at the start and at the end.
**D. A softer closing in weak voice** comes from the gap in C and A.

## 3. How I choose
**Texts for the choice:** the 24 sentences `choice` of `../where-lost-20261230/data/texts.json` (not used for a test of a source by rule before, but used for choices). For the number of wrong words: the lists of `men-clear` that are used up.
**Persons:** `man8` and `woman8` first, then `lower8`, `higher8`, with own numbers. `folds8` stays as the repaired folds of today, for comparison.
**Rules for the choice:**
1. Part A first, without chance: gap 0 (today), small, usual, large; windpipe on or off. Then B, then C on top.
2. A step is kept if NISQA or the near frame gets better by 2 standard errors, and UTMOS22 is not worse by more than 0.05.
3. For C this rule can fail (the record says so). Then I keep the smallest C that brings the peak of the cepstrum into the range of real readers and the change of the period into the range, and I say what it costs. The owner gets clips with and without C, because the owner's word "robotic" can be exactly this and the measures do not see a buzz well (NISQA nearly misses it, R).
4. No number of the test before the freeze.

## 4. Limits for the test (one time, 40 new sentences, all four persons, "now" against "new")
| measure | limit |
|---|---|
| NISQA-TTS; UTMOS22; near frame | told; not worse than now by 2 standard errors, UTMOS22 not by more than 0.05 |
| peak of the cepstrum | inside 10 to 90 % of real readers of that sex |
| depth between the harmonics, 4 bands | inside 10 to 90 % of real readers, or nearer than now |
| noise by band in the vowels (no new hiss) | not over the 90 % reader; not more than 1.5 dB over now, over 3.5 kHz |
| change of the period by loudness (`real.py`) | inside the range in 4 of 5 steps |
| hoarseness: share of frames that are more irregular than usual, broken voice | not more than the 90 % reader |
| words, Parakeet and small.en | not more wrong words by over 1 % clear and 2 % in noise |
| likeness to readers | not nearer to one reader than people are to each other (median of the nearest other) |
| clicks; largest sample | none; under 1.0 |
| audio thread | at most 25 % more than now |
| all other persons | equal samples (sha256) |

## 5. Forecasts (I, before any number)
| step | man | woman |
|---|---|---|
| A: NISQA; UTMOS22 | +0.10; 0.00 | +0.05; 0.00 |
| A: peak of the cepstrum | -0.5 dB | -0.5 dB |
| B | under 0.03 | under 0.03 |
| C: NISQA; UTMOS22 | 0.00; -0.08 | 0.00; -0.03 (she has rough folds already) |
| C: peak of the cepstrum | -2.5 dB | -1 dB |
| cost of the audio thread | +8 % | +8 % |
The largest risk: A makes the first resonance weak, so the voice gets thin or the words less clear. The mouth network learned its movements with the constant 90 %.

## 6. Log
