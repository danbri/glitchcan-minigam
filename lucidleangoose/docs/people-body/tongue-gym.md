# Tongue gym: could speech grow by practice, as rummage did?

22 December 2026. Design study by a subagent, for the owner's request to look at the physically based talker (`geckopeach/`). Nothing is
built. Line references are to master and to the `wip/geckopeach-*` branches on that day. The numbers in the experiment are design choices.

**Short answer.** The method transfers. The analogy is weaker in two places: the outcome judge, and hearing as a sense.

## What Geckopeach has now

- Body: 11 numbers (four tract-shape modes, lip opening and length, tip place and degree, body place and degree, velum;
  `geckopeach/src/articulators.js:31`) that set about 43 tube areas.
- Drive: a rule planner sends targets at set times; each number follows a critically damped spring with a fixed speed (`:37-43`, `:152-163`).
- Missing: muscle, force, articulator mass, tongue volume, a jaw state, contact force (degrees are clamped at 0, `:164-173`), and all senses.
- Cost: 7.7 to 25.7 times real time on one core, by record.
- That movement between sounds matters most is **not proved**: the boundary frames that closed 88-102% of the loss gap (interim, 13 sentences) are
  also about 64% of the speech time. The physics audit says that the articulators are not too slow; releases are late, and the tongue body does
  not move for /t d n s z/.

## Where the analogy breaks

- Outcome: "core lifted" is clear and cheap. "Understood" is slow and noisy, and a policy can exploit a recogniser.
- Inversion: many tract shapes give similar spectra. Spectral distance alone is a bad reward (copy synthesis: closer match, worse speech).
- Body: a tongue is soft and keeps its volume. The rummage arm has rigid links.
- Time: a median sound lasts about 80 ms. Hearing is too late to correct the same sound, but helps over many attempts.
- Discovery: rummage must search. Speech knows its target, so a good script is a stronger opponent.

## Smallest experiment

- **Body:** side view. Jaw, tongue body (x, y), tongue tip (two values), lips; six antagonist pairs. Constant tongue area. Contact with palate,
  teeth and lips. Fixed voicing.
- **Task:** vowel - /b d g/ - vowel, eight vowels. Action at 100 Hz: muscle drive added to a posture reflex.
- **Senses:** position, speed, muscle load, touch, the goal sounds with times, and its own formants 100 ms late.
- **Judge:** F1-F3 inside a tolerance, closure at the correct place and time, low effort. No recogniser in the loop.
- **Unseen tests:** held-out vowel pairs, faster timing, changed muscle strength, changed palate, jaw blocked open.
- **Opponent:** the present planner's targets, tracked by a tuned controller on the same muscle body.
- **Pass rule, set before the run:** 1,000 cases per set, three seeds; at least 10 points better on held-out pairs and on blocked jaw or changed
  palate, 95% interval without 0. With hearing removed, adaptation must get worse. If it only ties, muscles and practice add nothing here.
- **Cost estimate:** 1-2 hours for one run, 5-10 hours with seeds and ablations, on 4 cores.

## Limits and conflicts

- Do not promise better Geckopeach speech from this. Do not edit `geckopeach/`; its session has work in progress.
- `docs/geckopeach-text-to-control-20261215.md`, section 14, says to wait for the results of the 21 December plan. The owner decides.

## Prior work

[Teaching Machines to Speak Using Articulatory Control](https://arxiv.org/abs/2510.05619) (2025; read through a page summary): PPO, six syllables, one
policy each. [Jaw muscle activation by reinforcement learning](https://doi.org/10.3389/fnhum.2020.00188) (Abdi et al. 2020).
[Partial compensation for a blocked jaw](https://doi.org/10.1121/1.412060) (McFarland and Baum 1995).
[DIVA model review](https://doi.org/10.1016/j.neuroimage.2009.10.023).
