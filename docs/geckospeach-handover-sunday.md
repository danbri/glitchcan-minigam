# Geckospeach: state on 24 December 2026, 21:05 UTC, and how to go on on Sunday

**Old state. The newest state is in [`geckospeach-plan-20261229.md`](geckospeach-plan-20261229.md), last section (29 December 2026).**

For a person or a session that continues after the break without an assistant. The full handover of the same day: [`geckopeach-handover-20261224.md`](geckopeach-handover-20261224.md).
Newer facts can be on the branches: look at their last commits first.

## 1. What runs without an assistant

Reason: the owner, 2026-12-24: "We will lose claude access until Sunday soon / Please set up github ci to autonomously improve our work".

- Page for the owner: https://danbri.github.io/glitchcan-minigam/geckopeach/progress.html
- Workflow and its runs: https://github.com/danbri/glitchcan-minigam/actions/workflows/geckospeach-practice.yml . Stop: "Disable workflow" there. Start again: "Enable workflow", then "Run workflow" with an empty job.
- Programs and list of jobs: https://github.com/danbri/glitchcan-minigam/tree/wip/geckospeach-ci/geckopeach/ci (`README.md`, `jobs.json`). **Do not delete this branch:** the runners take their programs from it.
- Results: https://github.com/danbri/glitchcan-minigam/tree/ml/geckospeach-results . Labels from Kokoro: branch `ml/geckospeach-labels`.
- End: no part starts after 2026-12-28 06:00 UTC (`end` in `jobs.json`).

| job | what | state at 21:00 UTC |
|---|---|---|
| sound/control-0, -1 | man 3's sound network, today's loss, two seeds | first long parts run since 20:53 |
| sound/disc-0, -1 | the same with six small judges on spectra | **seed 1 stopped at 21:09: the gradient of the judges was not a number at step 1,000, when they start.** In repair at 21:16; look for later seeds |
| rhythm/label_michael_* | lengths and pitch from the inside of Kokoro | run since 20:43 |
| rhythm/h48 | small rhythm network, test of the chain | one part failed at 20:55, in repair |

**Proved:** short parts start the next part by themselves (the runs of `github-actions[bot]`); a part that failed on purpose did no damage to the page.
**Not proved at 21:00:** that long parts go on from each other, and that the start by the clock (minutes 13 and 43) works.

## 2. What a result means

- **No computer judge agrees with the owner's ear.** The training can make a number better and the voice not. It never changes the live voice.
- A result is of use only if the owner hears it as more like a person: the blind choice on the progress page gives a code; `geckopeach/ci/answers.mjs` reads it.
- Marks "words worse" (over 1 point more wrong words) and "fault" come from `judge.mjs`.

## 3. Listening results of the owner so far

| test | result |
|---|---|
| `real.html`, code GL3-MVN6B-2PSDM-J0ADC | recording 9 and 10 of 10, Kokoro 10, talk 9, **our man 3: 2 ("Robot, Robot")** |
| `which.html`, code GL4-XZ4N8-3NZZ9-FT06K | **no answer: the real speaker himself was not heard as a person in both clips (rule T1).** As description only: engine fitted to a recording 7, the recording 7, our network 3, audio book readers 9. Record: `geckopeach/research/natural-20261222/which/README.md`, section 12 |

https://danbri.github.io/glitchcan-minigam/geckopeach/which.html

## 4. First steps on Sunday

1. The question "sound or rhythm" is open (section 3). Read the codes of the progress page, if the owner has any: they say if the training made the voice better.
2. Open the progress page. Listen to "control" and "disc" beside today's voice. If they sound the same as today, say so; more hours alone are then not the answer.
3. Look for failed parts on the page of the workflow, and at `stopped` in the results.
4. Put the best network into a new listening test, with a real person among the clips, before it goes to the homepage.

## 5. Branches with open work

| branch | what | open |
|---|---|---|
| `wip/ana-speaks`, `wip/ana-speaks-merged` | Ana speaks with our voice, by reference; the second has her new body | merge the newest master (another session changes the physics), compare the failed tests with master, two checks, build, one release. Snapshot: https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/ana-speaks-2/#ana?do=speak&view=face |
| `wip/geckospeach-kokoro` | what we learn from Kokoro. Snapshot of the clips: https://danbri.github.io/glitchcan-minigam/geckopeach/snapshots/kokoro-1/ | pilot done (32,000 values; about 40 % nearer to Kokoro in length and pitch than our rhythm of today, but farther from our two human readers; nobody has listened); independent check. **Owner, 2026-12-24, about 21:30 UTC, verbatim: "Learning FROM KOKORO is ok".** So what our networks learn from Kokoro can go on the homepage, after the independent check and the ear of the owner |
| `wip/geckospeach-meaning`, `-check` | better melody (`data/prosody-man3.json`) | independent check; then the owner's ear |
| `wip/geckospeach-plan-sound` | plan for the sound | nearly complete |
| `wip/geckospeach-plan-rhythm` | plan for the rhythm | stopped; the training on GitHub took its place |
| `wip/geckospeach-ci` | the training | in use |

Finished, the owner can delete them: `wip/geckospeach-` clean, clean-a11y, clean-eng, compact, lab, npm, pages, physics, polish, release, live, ladder, reading, real, which.
Stopped searches with a record: `wip/geckospeach-waver`, `wip/geckospeach-teacher`.

## 6. Wishes of the owner that are open

- A good woman's voice for Ana ("pity we dont have a goid female voice yet"). Kokoro's best women: Heart, Bella, Emma. First find what makes man 3 a robot.
- Test builds must go online at once, as snapshots (rule in `CLAUDE.md`).
- Python is accepted for offline scripts (rule in `CLAUDE.md`); browser code is JavaScript and shaders.
- npm package `@foafos/geckospeach`: built, not published; only the owner can publish it.
