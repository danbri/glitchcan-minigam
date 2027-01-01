# Stepping in place on request

Goal: with the `step` request, Ana lifts her feet in turn and stays up. Her network still commands only the 150 muscles.

## Wiring

In [ana-feedback-lateral.mjs](../../../scripts/ana-feedback-lateral.mjs), `stepper`. It uses five of the 120 central cells.

- The `step` intent cell becomes a plain copy of the request.
- Cells 7 and 55 form an oscillator. Without a request both are held near -1. A request releases them. Positive cell 7 means weight to the right.
- Cell 7 moves the target of the sideways balance loop, as the `left` and `right` requests do.
- Cells 37 and 40 lift the right and the left leg. Each becomes active when the oscillator is on the other side **and** its own foot has less load than the other foot. Output: hip flexors, knee flexors and toe lifter on, calf and vasti less. In the other leg: more vasti and hip abductor (`pressVasti`, `pressHip`).

The load condition follows the observation in human and animal walking that a leg begins its swing only after it is unloaded. ChatGPT is asked for a source review in https://github.com/danbri/glitchcan-minigam/issues/1177.

## First trials, 1 January 2027

Reference body, balance gains of stand-4, request from 1 s, trials of 8 s. A lift is a foot with no load for 0.06 s or more.

| Gains | Result | Lifts |
| --- | --- | --- |
| `stepShift` 0.5, no press of the standing leg | falls at 5.6 s | left 2, right 1 |
| `stepShift` 0.6, `stepTime` 0.15 | falls at 3.8 s | left 1 |
| `stepShift` 0.45, `stepTime` 0.35 | falls at 6.9 s | left 1 |
| `stepShift` 0.6, double lift | falls at 2.9 s | left 1 |
| `stepShift` 0.5, `pressVasti` and `pressHip` 0.15 | **up for 8 s** | left 2 |

The load moves from foot to foot in a steady rhythm of about 2.2 s, but the right foot does not leave the ground. On six new bodies with a similar setting, three fell before 5 s.

## Search

[ana-step-search.mjs](../../../scripts/ana-step-search.mjs), 14 step gains, 12 candidates on six new bodies in each generation, 6 s trials. The balance gains stay fixed. The step cells are nearly silent without a request (cell 7 rests at -0.98), so standing should not change; the promotion test checks that.

Score, at most 10: 3 for staying up, 2 for unloading each foot in every 2.5 s, 4 for alternating lifts of 0.1 to 0.6 s (full at one lift each second), 1 for an upright trunk.

Seeds 71 and 72 (first step 0.6), 73 and 74 (1.0), on GitHub runners.

## Separate lift muscles, after the audit for issue 1177

[The audit](stand-3-audit.md#b-stepping-in-place) found that the lift command works against itself: rectus femoris also extends the knee, and the hamstrings also extend the hip. At the first gains the net hip moment of a lift can even be extension. Changes:

- Own gains for iliacus (`liftHip`), rectus femoris (`liftRectus`), gluteus maximus (`liftGlute`), soleus (`liftCalf`) and gastrocnemius (`liftGastroc`). Without them, the old wiring applies.
- `stepSense`: the load difference advances or delays the oscillator.
- `stepBias`: moves the centre of the rhythm sideways. It corrects the left-right difference of the first trials: 0.1 gives lifts of the right foot, too.

Reference body, 8 s: with separate muscles, 6 of 8 settings stayed up, but the feet kept a small load. Before, 3 of 8 stayed up, with one to three lifts.

Searches: seeds 75 to 78 from stand-5, 14 gains (run 53212464084). Seeds 81 to 84 from `start-lift.json`, 19 gains.
