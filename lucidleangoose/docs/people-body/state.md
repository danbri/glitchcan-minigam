# Sharper sight, movement, and a body state between rest and danger

Owner, 2026-12-22, verbatim: "We should give them somewhat higher definition vision, weighted signals for danger/fight vs home/safe/rest settings".

Status: work in progress. Builds on `ana-eyes.md`.

## Rule for the number of pixels, written before the results (2026-12-22, 16:10 UTC)

Three retinas: 480 pixels (now), 1056 (each direction twice as fine between 1 and 10 degrees), 1920 (twice as fine everywhere). All have the same field,
the same red pops and the same movement signal. Each gets the same 25 minutes of lessons on 4 cores from the same start network (`ana-start`) with
the same teacher, seeds 1, 2 and 3. Then `exameyes3` with validation cases.

- Score of a seed: the mean of the wins on the next 400 page bins and on the seven sets (Practice, Height, Place, Strength, All, Push, Shape).
- A larger retina replaces the smaller one only if its mean score is at least 2 points higher, and at least 8 of the 9 pairs of seeds
  (large against small) are in its favour, and one control step takes less than 2 ms on the CI computer.
- Compare 1056 with 480 first, then 1920 with the winner. If none passes, 480 stays.
