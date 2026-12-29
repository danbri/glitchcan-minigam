# Contract for the autonomous training on GitHub (24 December 2026, 20:25 UTC)
Reason: the owner said at about 20:20 UTC, word for word: "We will lose claude access until Sunday soon / Please set up github ci to autonomously improve our work". The time until the loss is not known. So: a small thing that RUNS on GitHub comes first (target: within 30 to 40 minutes), improvements after it. No step may need an assistant.

Repository danbri/glitchcan-minigam (public, so the standard runners cost nothing: 4 cores, 16 GB, at most 6 h for a job).
Branch of the training code: wip/geckospeach-ci (worktree /home/user/wt-ci, sparse: geckopeach, docs, .github, packages/geckospeach). It has master + the plan for the sound + the Kokoro work. All three agents push to it: small commits, `git pull --rebase` first, only your own files.
Rules for the voice: geckopeach/skills/geckopeach/SKILL.md; plan docs/geckospeach-plan-sound-20261224.md; Kokoro geckopeach/research/natural-20261222/kokoro/README.md.

## Pieces
- `geckopeach/ci/<kind>.sh <out> <state> <minutes> <arm> <seed>`: one leg of one job on one runner. kind = sound | rhythm. `state` = folder with everything that the last leg of the same kind, arm and seed left (empty at the first leg). It installs what it needs (pinned versions; caches in ~/.cache), gets its data by itself, works for at most <minutes>, stops cleanly, and writes into `out`:
  - `state/` for the next leg (weights, optimiser, step number; under 60 MB)
  - `result.json` = { kind, arm, seed, leg, step, hours, measures: { name: number }, stopped: "" or the reason, notes }
  - `clips/<text id>.mp3` made by the PAGE's engine (JavaScript, the same code as the homepage) from the present weights: the same eight fixed sentences in each leg; rate and register as the homepage
  - `net/`: the weights in the format of the page (under 1 MB), so that the best one can be used on Sunday without new training
  A leg that fails must not destroy the state: the next leg goes on from the last good one.
- `.github/workflows/geckospeach-practice.yml` (on master): schedule and workflow_dispatch; matrix of kind x arm x seed; at most 12 runners at one time (other work and the Pages deploy use runners, too); each leg at most 5 h; concurrency so that two rounds of one job never overlap; results to the branch ml/geckospeach-results; nothing ever to master. Automatic end: no leg starts after 2026-12-28 06:00 UTC, and an arm that meets its stop rule does not start again.
- `ml/geckospeach-results`: `index.json` (all results, newest last), `<kind>/<arm>-<seed>/leg-<n>/{result.json,clips,net}`. State between legs: artifacts or a branch that is overwritten, not the history.
- `geckopeach/progress.html` (on master): the owner's page on a phone without any assistant: reads index.json and the clips from raw.githubusercontent.com, shows in plain words what runs, when the last result came, a small chart (SVG or D3, no PNG) of the measures by hours of training, and the clips: today's homepage voice, the newest and the best of each arm, with the same sentence beside each other. A blind choice "Which sounds more like a person, A or B?" with the answer kept in a short code to paste later (as in geckopeach/real/). No claim that a number means natural.

## Honesty and safety
- No computer judge agrees with the owner's ear. So CI never replaces the live voice. It trains, measures, sorts out failures (words wrong, no sound, clicks, stop rules of the plan) and gives clips. The owner decides.
- Fixed limits before the start: more than 1 point more wrong words than today's man 3 = marked "words worse".
- No secrets, no tokens in files, no input text in a shell without quoting; permissions: contents read, only the job that keeps the results writes.
- LANGUAGE RULE in CLAUDE.md (new today): new code only in Lean, JavaScript or shaders without the owner's agreement. The training is existing Python. So: use the existing Python programs (master or wip branches) with their options; ALL new glue, control, judging, tables and pages in JavaScript (Node) or a few lines of shell in the workflow. If a change in Python cannot be avoided, keep it as small as possible, on wip/geckospeach-ci only, never on master, and list each one in geckopeach/ci/README.md under "Python changed", so that the owner can decide. The owner has been asked.
- Python needs a true test on a GitHub runner, not only here. This machine is full (load 20): test here only very short, test on GitHub.
- Commits end with:
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01YA9gERBTES9GzL9XvFwvLZ
- No model name of the assistant in other places, no owner's email, no emoji, plain short English, "the owner" or "they". No rm with a shell variable as target. Commit and push at least every 15 minutes in this work.
- GitHub from here: `gh api` only (REST). Start a run: gh api -X POST repos/danbri/glitchcan-minigam/actions/workflows/geckospeach-practice.yml/dispatches -f ref=master -f 'inputs[...]=...' ; look: gh api repos/danbri/glitchcan-minigam/actions/runs?per_page=10 , .../actions/runs/<id>/jobs , .../actions/jobs/<id>/logs .

## How the frame works (as built, 24 December 2026)
- One run = one leg of one job, named `leg <kind>/<arm>-<seed>`: `plan` (is the job still due?), `leg` (no write permission), `keep` (writes the results), `next` (starts every job that is due and does not run). So a job never waits for the others. A run without a job (`control`) does only the last step; the schedule makes one at minutes 13 and 43, for the case that a `next` was lost.
- The list of jobs is `jobs.json` here. Fields: kind, arm, seed, minutes (at most 300), name and what (texts of the page), legs (a maximum), paused, hidden (not on the page), priority (a higher number starts first; without it the job with the fewest legs), chart { measure, name, better }. Changes work at the next start; the workflow stays as it is.
- The rule for a start is `due()` in `lib.mjs`: not running, not paused, no text in `stopped`, `legs` not reached, before `end`, at most `max` at one time. After a failed leg a job waits 24 minutes, then 48 and so on; 6 failed legs one after the other end it. To start such a job again: give it a new seed or arm.
- `leg.mjs get` takes the newest artifact `state-<kind>-<arm>-<seed>` (kept for 21 days); if no artifact can be read the leg fails, it does not begin again from zero. `leg.mjs run` starts `<kind>.sh`, ends it 35 minutes after its time, and checks the result. The state is replaced only after a good leg, or if the script made the file `out/state.ok`.
- `keep.mjs` adds to `ml/geckospeach-results` and never changes the order of `index.json` (the codes of the page use it). New files of `out/share/` go to `ml/geckospeach-labels/<kind>/`; a file that is there is never changed.
- `clips.mjs` makes the clips and the 40 texts of the words test and calls `judge.mjs`. `reference.json` = today's man 3 on a runner. The same sound gave 2.2 to 2.9 % wrong words on three runners, so the mark "words worse" (over 1 point) has some chance in it.
- `answers.mjs` reads the codes of the blind choice on https://danbri.github.io/glitchcan-minigam/geckopeach/progress.html .
- Do not delete the branch wip/geckospeach-ci: the runners take their programs from it.
- New on 29 December 2026: `hand: true` in a job = its first part starts only by hand, `gh api -X POST repos/danbri/glitchcan-minigam/actions/workflows/geckospeach-practice.yml/dispatches -f ref=master -f 'inputs[job]=sound/hear-0'`; then it goes on by itself. `end` in a job = its own end, in place of the end of the list (28 December); so the old jobs do not start again. `rule` = limits in `rules` of `jobs.json`, fixed before the first run; `verdict()` in `lib.mjs` reads them, `rule-test.mjs` checks them, and `keep.mjs` writes the state into `verdicts` of `index.json`.
- Kind `save` (`save.sh`, `save.mjs`): the newest full states (weights, optimiser, step number) of ended trainings go from the artifacts to the branch `ml/geckospeach-weights`, with a list of sizes and sha256, because artifacts end after 21 days. To go on with a training: put the files of its folder into the `state` folder of the leg.
- `heard/` in a result: clips of recorded sentences of the arm hear (`sound/HEAR.md`).
