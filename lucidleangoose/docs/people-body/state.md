# Sharper sight, movement, and a body state between rest and danger

Owner, 2026-12-22, verbatim: "We should give them somewhat higher definition vision, weighted signals for danger/fight vs home/safe/rest settings".

Status: done, except the network on the page (`people-inner`, which did not practise with the state). Builds on `ana-eyes.md`.

## Rule for the number of pixels, written before the results (2026-12-22, 15:26 UTC)

Three retinas: 480 pixels (now), 1056 (each direction twice as fine between 1 and 10 degrees), 1920 (twice as fine everywhere). All have the same field,
the same red pops and the same movement signal. Each gets the same 25 minutes of lessons on 4 cores from the same start network (`ana-start`) with
the same teacher, seeds 1, 2 and 3. Then `exameyes3` with validation cases.

- Score of a seed: the mean of the wins on the next 400 page bins and on the seven sets (Practice, Height, Place, Strength, All, Push, Shape).
- A larger retina replaces the smaller one only if its mean score is at least 2 points higher, and at least 8 of the 9 pairs of seeds
  (large against small) are in its favour, and one control step takes less than 2 ms on the CI computer.
- Compare 1056 with 480 first, then 1920 with the winner. If none passes, 480 stays.

### Result: 480 pixels stay

CI run 51098364257, logs in `rummage/ana/eyes-size/`. Score = mean of eight win rates (%), three seeds.

| pixels | scores | mean | against 480 | pairs won | belief error | lesson steps in 25 min | control step on CI |
|---|---|---|---|---|---|---|---|
| 480 | 76.1, 75.3, 74.0 | 75.1 | | | 32-34 mm | 2.1-3.5 million | 0.6-1.0 ms |
| 1056 | 76.8, 76.0, 76.1 | 76.3 | +1.1 | 7 of 9 | 31-32 mm | 1.8-2.1 million | 0.6-1.6 ms |
| 1920 | 76.9, 77.0, 75.8 | 76.6 | +1.4 | 8 of 9 | 29-34 mm | 0.8-2.4 million | 1.0-1.1 ms |

Neither passes the rule (at least +2 points), so the page and the next practice keep 480. The direction is in favour of more pixels, and the large
retinas had fewer lesson steps in the same time, so a small gain is possible but not proved. The cores are near and large in these bins: a task with small
or far things would test detail better. The sizes stay in the code as build options (`--features sharp2`, `sharp4`).

## Confirmation of the body state: the rule, before the result (2026-12-22)

The numbers of `mood.rs` were chosen by hand on the page bins 1-40, in seven rounds. A result on those bins is therefore no proof.
During that work one case was added (a small still red ball) after the case of the large moving red ball showed no difference,
and one test situation was corrected (the core is grey when "nothing happens", because the red core is itself a red pop). All three
cases stay in the test and are reported. The numbers are now fixed. The confirmation is one run of `state3` on the page bins 41-160
(`state3 ana-eyes.pi 120 all 40`), which were not used for the design. Limits as in the program: danger looks at least 0.1 s sooner than home with
t below -3; fewer pulls and less effort at home with t above 3; at home at most 5 % fewer wins than with no state.

### Result of the confirmation

Full output: `rummage/ana/state/confirm.txt`. One network (seed 2 of the long practice), 120 new bins, paired. It was run one time.

| case | looks at it: home / danger (of 120) | danger sooner by | pulls of the eyes: home less by | effort: home less by | wins: no state / home / danger |
|---|---|---|---|---|---|
| dark ball 12 cm, 2 m/s | 40 / 87 | 0.44 s (t -6.2) confirmed | 1.6 (t 9.7) | 1.07 (t 4.3) | 120 / 119 / 119 |
| still red ball 6 cm | 28 / 48 | 0.12 s (t -2.0) NOT confirmed | 1.3 (t 5.3) | 0.96 (t 3.0) | 120 / 118 / 118 |
| red ball 12 cm, 2 m/s | 108 / 119 | 0.08 s (t -2.4) NOT confirmed | 4.2 (t 8.0) | 5.23 (t 6.1) | 117 / 116 / 84 |

- A fast dark thing: the state decides if she looks. With no state she never looks at it, because the old reflex knows only red.
- A red thing: the state does not make a proved difference in time. The red reflex takes the eyes in all states, after about 0.9 s for the large ball.
- "Less effort" is home against danger. Home against no state is not less (2.79 against 2.71 in usual bins): danger costs effort, rest saves none.
- "Danger" is not measurably faster than "usual" in any case (dark ball 1.17 s against 1.08 s). The difference is between home and the other two.
- Danger has a cost: with the large red ball she wins 84 of 120 and falls 10 times.
- State off, new inputs with zero weight: 4284 control steps in 80 bins, 0 different.
- The levels rise and fall as designed: a push 0.29 to 0.58, a dark ball that flies past to 0.62, a red ball to 0.48; back near the start after 31 s.

### Designed and learned

- Designed by hand: all of `mood.rs` (causes, weights, times, all effects), the movement path of the retina, the bias on the attention.
- Learned: how to move with less effort at rest, and to keep the task in all states (`ana-state.pi`, last section). In `ana-eyes.pi`, and in `people-inner.pi` on the page, nothing
  of the state is learned: its 4 inputs have zero weight.

### Interface for faces, voice and stories

`env.stir(place)` starts the state; without it the code is skipped. `env.mood: Option<Box<Mood>>`:

| read | meaning |
|---|---|
| `level` | 0 rest, 0.3 usual, 1 danger. Rises in 0.3 s, falls in 10 s |
| `danger()`, `rest()` | distance from usual, 0 to 1 each; one of them is always 0 |
| `cause[k]`, `why()` | strength of each cause (names in `CAUSES`), and the strongest now |
| `known`, `firm` | how known the place is, how steady she stands, 0 to 1 |

On the bin page `drawMood` in `ana.js` writes `mesh.userData.signal` for the face (`faces.md`): `arousal` = level, `danger` = danger(), `busy` = 1 while a
cause is active. Blink rate and breath come from the face module. With the state off, the face uses its own estimates.

Write only `place` (-1 home to 1 dangerous). It moves the resting level by at most 0.3; the senses can still take it to 1 or lower.
`feel(k, x)` adds a cause: `Env::rouse` gives tiredness with `feel(5, tired)` from the inner sense (the most tired of five limbs, as felt).

## Second confirmation: the rule, before the result (2026-12-22)

The page showed a fault: with the place "home" the level went to 0.4-0.6 because of movement that she made herself. In 30 bins of 5 s (bins 201-230)
two thirds of the images with movement showed the background, which moves when her head travels. Two changes were made after the first confirmation:
movement counts less when her head travels fast (her balance organ gives the speed; factor exp(-(v / 0.2 m/s)^2)), and a red pop counts only
when two images in a row show it. High levels at home fell from 5 to 2 of 30 bins. So the first confirmation is not valid for the present code. The
second one is one run on the page bins 281-400 (`state3 ana-eyes.pi 120 all 280`), with the same limits. Both results stay here.

### Result of the second confirmation

Full output: `rummage/ana/state/confirm2.txt` (120 new bins, one run).

| case | looks at it: home / danger (of 120) | danger sooner by | pulls: home less by | effort: home less by | wins: no state / home / danger |
|---|---|---|---|---|---|
| dark ball 12 cm, 2 m/s | 1 / 85 | 0.82 s (t -16.4) confirmed | 1.6 (t 15.9) | -0.01 (t 0.0) NOT confirmed | 118 / 115 / 120 |
| still red ball 6 cm | 3 / 44 | 0.32 s (t -6.9) confirmed | 1.8 (t 8.0) | 0.62 (t 1.7) NOT confirmed | 120 / 115 / 117 |
| red ball 12 cm, 2 m/s | 41 / 119 | 0.85 s (t -17.9) confirmed | 3.6 (t 7.4) | 3.46 (t 4.1) | 117 / 107 / 90, home fails the limit |

- The eyes do what was asked: sooner in danger, fewer glances at home. This holds for one network and hand-chosen numbers.
- The muscles do not: at home she needs the same effort, because the trial is longer (56 steps against 50), and she loses some wins.
- Cause, on bins 1-120 (used before): the softer balance reflex at rest gave most falls and effort. It is removed. Slower eyes alone also make the
  trial longer. The network practised only in the usual state, so each change of her body at rest is a disturbance to it.

### Third run: the code on the page

After the softer reflex was removed, `state3 ana-eyes.pi 120 all 520` was run one time on new bins (521-640), same limits: `rummage/ana/state/live.txt`.
Danger looks sooner by 0.76 s, 0.43 s and 0.90 s (t -14.7, -8.6, -22.1). Pulls at home are fewer by 1.9, 2.0 and 3.7 (t 13.2, 8.2, 7.4). All six are confirmed.
Effort at home is less than in danger by 0.94 (t 3.1), 0.49 (t 1.3, NOT confirmed) and 3.13 (t 3.4). In usual bins home needs 2.76 and no state 2.57: rest does not save effort.
Wins at home against no state: 119/120, 115/120, and 109/118 with the large red ball (this fails the limit).

## Practice with the state on: the rule, before the result (2026-12-22)

Job `ana-state`, 90 minutes from `ana-eyes`: seeds 1-3 with the state (a random place in three of four trials; at rest effort costs up to four
times as much; in some trials a ball from the side), seeds 4-6 the same time without it. Test: `state3` on the page bins 401-520, and the seven sets.
"Less effort at home" is confirmed when, for at least 2 of the 3 seeds with the state, home needs less effort than danger with t above 3 in all three
cases, and at home she wins at most 5 % fewer bins than with no state. The skill is kept when the mean of the seven sets is at most 1 point below seeds 4-6.

### Result: practice with the state passes

CI run 51112248915, 90 minutes each, logs in `rummage/ana/state-practice/`. Bins 401-520, the same for all seeds.

| | seeds 1-3, with the state | seeds 4-6, without it |
|---|---|---|
| Effort: home less than danger, dark ball | 0.53, 0.52, 0.52 (t 13.3, 9.5, 14.4) | 0.04, 0.29, 0.65 (t 0.3, 1.0, 2.7) |
| the same, still red ball | 0.52, 0.51, 0.60 (t 14.0, 7.9, 11.4) | 0.07, 0.37, 0.58 (t 0.5, 1.9, 2.2) |
| the same, large red ball | 0.73, 0.59, 0.62 (t 3.4, 5.4, 7.2) | -0.13, 0.47, 1.74 (t -0.3, 1.0, 3.0) |
| Wins at home, large red ball | 120, 120, 120 of 120 | 113, 114, 119 of 120 |
| Wins in danger, large red ball | 119, 120, 120 | 117, 116, 111 |
| Danger looks sooner than home (three cases) | 0.56 to 1.17 s | 0.44 to 1.13 s |
| Effort in usual bins: home / no state | 2.41/2.56, 2.32/2.54, 2.53/2.58 | 2.72/2.56, 2.65/2.47, 2.77/2.64 |
| Mean of the seven sets, no state | 97.3, 96.9, 97.6: mean 97.3 % | 98.5, 97.1, 98.4: mean 98.0 % |

- All three seeds with the state pass all limits; none of the other three does. The skill is kept by the rule (0.7 points lower, the limit is 1).
- What practice gave: the saving of effort at rest, and no more lost wins because of the ball. The looking is designed; practice did not make it.
- Seeds 1-3 differ from 4-6 in two ways, the state and the ball in some trials. This test cannot tell which of the two saves the wins with the ball.
- Checkpoint: `rummage/checkpoints/ana-state.pi`, seed 3, chosen by the seven sets. It is not on the page, and it does not have the inner body sense.

## The network for all twelve, with the inner body sense (2026-12-22)

The bin page now uses `people-inner.pi` for all persons. It did not practise with the state. `state3 people-inner.pi 120 all 640` was run one time with
Ana's body on new bins (641-760), same limits: `rummage/ana/state/people-inner.txt`.

| case | danger sooner than home | effort: home less by | wins: no state / home / danger |
|---|---|---|---|
| dark ball 12 cm, 2 m/s | 0.10 s (t -3.5), just under the limit: NOT confirmed. Danger looks at it in 17 of 120 | 3.11 (t 7.3) | 120 / 120 / 112 |
| still red ball 6 cm | 0.24 s (t -7.6) | 2.75 (t 6.5) | 120 / 120 / 110 |
| red ball 12 cm, 2 m/s | 0.44 s (t -9.5) | 11.87 (t 12.5) | 117 / 120 / 52, and 12 falls in danger |

Rest is good with this network. Danger is a strong disturbance: more than twice the effort of the usual state, and most bins are lost with the large ball.
`ana-state` shows the repair: practice with the state (`STATE=1 train3`) from `people-inner`. This is not done. The other eleven bodies were not tested with the state.
