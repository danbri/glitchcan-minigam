# Practice on GitHub CI

22 December 2026. Workflow: `.github/workflows/muscle-practice.yml` (start it by hand: Actions, muscle-practice, Run workflow).

- **Inputs:** `job` (step-reflex, flat-arm, ana-reach, ana-script, ana-lessons, tongue), `minutes` (1 to 330), `seeds` (1 to 16). Each seed is one job with 4 cores.
- **Results:** branch `ml/results`, folder `<run id>-<job>/seed-N/`. Copy the results that matter into `docs/` on `master`.
- **ana-reach:** practice from zero. **ana-script:** tunes the scripted opponent. **ana-lessons:** copies the script (a third of the time, at most 40
  minutes), then practises. See `rummage-ana.md`.
- **flat-arm** is not tested on CI.
- Runners differ: in one run the fastest seed did 2 times as many steps as the slowest. Compare seeds by steps, not by minutes.

## First result: step reflex

Run https://github.com/danbri/glitchcan-minigam/actions/runs/50964781278 : 14 seeds, 20 minutes each, all succeeded. The whole run took less than
25 minutes. The end score on 600 common trials rose from 0.748 (hand-set, 200 trials) to between 0.969 and 1.002. All gain sets and tables:
`rummage/ci/step-reflex-50964781278.json`. The rating that chose the set: `rummage/ci/step-reflex-rating.txt`, sets 0 to 4 = hand-set, seeds 1, 4, 9, 13.
A cross-entropy search shares nothing between seeds, so 14 seeds give 14 tries, not one search that is 14 times faster.

## Limits

- Standard runners are free for a public repository. A job can run for 6 hours; the free plan runs 20 jobs at the same time, and the Pages
  deployment uses the same 20. Keep `seeds` at 14 or less.
- There is no GPU on the free runners.
- GitHub's terms say that runners are for work on the repository's own software project, and must not be a disproportionate burden. Practice of
  this project's own characters fits that, in our reading. Do not spread this work over other repositories to get more machines.
- Limits: https://docs.github.com/en/actions/reference/limits . Terms:
  https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features
