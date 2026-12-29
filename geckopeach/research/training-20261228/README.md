# What the training on GitHub gave (24 to 28 December 2026)

Results: https://github.com/danbri/glitchcan-minigam/tree/ml/geckospeach-results . Programs: https://github.com/danbri/glitchcan-minigam/tree/wip/geckospeach-ci/geckopeach/ci .
**No person has listened to anything of this folder.** No number here says that a voice is like a person.

## 1. Rule for the choice (written 29 December 2026, 03:15 UTC)
What I had seen when I wrote this: the measures of all legs in `ml/geckospeach-results` (losses, damage measures, words of base.en, distances to Kokoro). So the choice between the arms is not blind to these.
What I had not seen: any score on the new texts of section 5 (24 fresh sentences, two other recognisers), and any picture or clip of the chosen files.

**Sound (arms control, disc, band, period; seeds 0 and 1)**
1. Out: an arm that is worse than the homepage by more than one standard error, in both seeds, in one of the eight damage measures (`bdl_`, `man3_`: level, beat, border level, border beat).
2. Of the rest: the arm with the largest mean gain over the eight measures (mean of both seeds, in % of the homepage).
3. The seed with the smaller `heldout_spectral_ten`.
4. The last leg of that seed whose network file can be read by the page. Not the "best" leg: legs differ by chance.
5. Safety on the fresh texts: more than 1 point more wrong words than the homepage with BOTH recognisers, a click, or a value that is not finite -> the file is out and the next arm of step 2 comes.

**Rhythm (arms h48 to h384, g48 to g144)**
1. The file must be under 1 MB (limit of the contract of 24 December).
2. Arms with `spread` are not candidates: they have more error by their nature, so the same measure cannot compare them. They are a question for the ear.
3. The smallest sum of length error and pitch error, each in % of the homepage, at the last leg; mean of the seeds for the arm, then the better seed.
4. The same safety rule as for the sound.
5. The woman: the arm `g96heart` (one seed only), last leg.
