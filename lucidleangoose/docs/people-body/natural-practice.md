# Methods for natural movement in practice (24 December 2026)

The owner asked for methods that make learned movement look natural (dance, apple cores in a bin, apples on a tree). This is the list, checked against the code on `wip/dance`.

| Order | Method | Now | Source |
|---|---|---|---|
| 1 | Practice noise that is connected across muscles and changes slowly: noise in the last hidden layer, kept for some steps | `bin/train3.rs`: one new normal number for each drive at each step | [Lattice](https://arxiv.org/abs/2305.20065) (20 to 60 % less energy in reach and object tasks of MyoSuite; for pose tasks independent noise was better); [DEP-RL](https://arxiv.org/abs/2206.00484) |
| 2 | Mirror: each trial also gives its mirror image to the learner | not in the practice programs | general practice; no number measured by us |
| 3 | The weight of the effort cost goes up only while the task succeeds | fixed weights in `comfort.rs` | [Schumacher and others](https://arxiv.org/abs/2309.02976), up to 90 muscles, no demonstrations |
| 4 | A judge of style that learns from real movement | not used | [AMP](https://arxiv.org/abs/2104.02180). Data: the owner decides in issue 1175 about the 1920 film |
| 5 | One base network for balance, reach and weight shift that each skill steers | one network for each skill | larger work, after 1 to 3 |

Newer imitation work with 416 ([MuscleMimic](https://arxiv.org/abs/2603.25544)) and 700 muscles ([whole-body emulation](https://arxiv.org/abs/2603.29332)) needs recordings and parallel simulation on graphics chips.

**Test rule, written before a run.** Compare 1, 2, and 1 with 2 against the present method: same task, same start network, same minutes, four seeds each. Report success, falls, effort, trembling (mean change of the drives per step), difference between left and right, and time to a fixed success. Keep a method only if success and falls are not worse in the mean of four seeds. For the mirror, check first that senses and drives turned twice give the first values again, for each number.

Do not mirror a thing that has a side: the place of the apple is mirrored with the body, the handedness of a teacher is not.
