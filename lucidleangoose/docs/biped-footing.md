# A foothold for any biped

The first shared skill answers "Would this foot have support here?" The world can still change before touchdown. This is an engine experiment with two real body bindings and a muscle solver test. The live worlds still use their existing controllers.

## What goes in a character

| Share or specialise | This experiment | How to extend it |
| --- | --- | --- |
| All bipeds | [Footing](../src/engine/biped-footing.js) tests each required contact against a signed distance and upward normal. It returns the first viable candidate or none. | Share tests for the intended action, such as finding a foothold, transferring load or recovering. Keep observations in physical units. |
| Body | [Human](../src/engine/muscle-footing.js) uses the heel and forefoot on both sides of the sole. [Wharf gull](../src/worlds/gull-footing.js) derives three toe tips per foot from its standing Lucid field and checks both feet for a perch. | Bind the actual anatomy, senses, reach and available actuators. A bird may perch without possessing a human ankle controller. |
| Practised activity | A runner adds an opposite-foot preview to the same rule on any compatible biped. This is a look ahead, with no ballistic phase or running controller yet. | Add requirements by composition. A human can also be a climber or a dancer. Choose contact sets appropriate to the phase, e.g. forefoot support during toe-off. |
| Individual | The caller ranks the candidates. The solver owns current pressure, balance, muscle state and recovery. | Keep fatigue, learned preferences and history per actor. A fork can share an immutable skill definition while keeping its own state. |

For an Ana save, reference the versions of the [body tree](people-body/body-tree.md), body binding, skills and any compatible learned policies. Include their live state and the identities of supporting world objects for a restore. Test a learned controller against its expected observation order, action channels, body dimensions and update rate before reusing weights. A common decision rule by itself gives no evidence that a neural controller transfers. See [physical skills](people-body/physical-skills.md).

## One Lucid field for the surface

An authored field in metres goes through [compileField](../src/engine/field-program.js). For a union of boxes, including rotated and rounded ones, `lucidSupports` converts the outer half extents to the solver's core half extents. The sensor and the JS and WebGPU contact solvers then use the same solids. Unsupported primitives and operations throw. Rebuild this snapshot after physical edits. Never use a camera's visible subset to decide what exists.

The human binding uses the [17 links and 62 muscle actuators](../src/engine/characters/muscle-body/model.js) of the physical model, with capsules and sole points for contact. The [authored body field](people-body/sdf-body.md) and rendered clothing are more detailed. This test makes no claim about contact with every skin or fabric fold. The gull uses the actual [model](../public/wildlife/gull.json) for sensing only.

Each required point must be within 2 mm of the surface with an outward unit normal whose Y component exceeds 0.5. This is a local geometry check. Friction, momentum, body clearance, moving supports and time until impact still matter. The human trial starts with load on both feet, on level ground at Y = 0. JavaScript selects one voluntary request. The [solver](../src/engine/characters/muscle-body/solve.js) handles shift, swing, contact and recovery. No pose is written and the preview is never queued.

## Measurements

* On a deck ending at X = 0.48 m, the candidates were X = 0.48, 0.46, 0.30 and 0.15 m. The gull accepted 0.46, the human 0.30 and the runner 0.15, leaving room for the other foot at 0.30. X denotes the centre of the bird’s feet or the position of the human ankle.
* Across 160 sample points on two edited or rotated rounded boxes, the distance from the room and the Lucid evaluator agreed within 1e-10 m. [Lean](../lean/Footing.lean) checks the exact axis conversion and proves the abstract selection rule preserves the inherited test and rejection of an entirely unsupported list. Floating point, the JS implementation and successful balance remain empirical checks.
* With the deck removed 74 ticks into the request, during swing, the body reported zero foot contacts over the following 120 ticks and its centre of mass dropped more than 0.8 m. This checks that a successful preview cannot hold the body up.

The physical trials below start after 80 settling ticks at 240 Hz. Offer 22, 15 and 8.5 cm in order after discarding an unreachable 3 m candidate. A touchdown requires prior lift, then over 30 N within 25 mm of the chosen ankle X. Times start at the request.

| Deck end X (m) | Requested stride (cm) | First load (tick) | Ankle X at load (m) | Peak in window (N) | Ankle X after 1 s (m) |
| --- | --- | --- | --- | --- | --- |
| 1.00 | 22 | 132 | 0.1852 | 760.9 | −0.0514 |
| 0.48 | 15 | 120 | 0.1224 | 1414.9 | −0.0378 |
| 0.35 | 8.5 | 114 | 0.0614 | 1972.1 | −0.0337 |
| 0.23 | withheld | — | — | — | — |

**Failure to retain progress.** All three loaded steps retract under recovery. The short step also has the highest load spike. Next measure the transfer of centre of mass over the new support, trailing-foot unloading and second step under disturbance. Preserve the right to abort or fall. Sustained walking and running remain open.

The separate Chromium SwiftShader test sends the chosen 15 cm request to WebGPU and compares independently integrated link positions with JS at ticks 80, 110, 145, 175 and 205 from initialisation. Maximum coordinate difference was 0.0877 mm. This checks solver agreement through early touchdown. It gives no hardware speed measurement and no evidence for GPU inference of the skill.

## Reproduce from lucidleangoose/

```sh
node --test tests/biped-footing.test.js
node scripts/muscle-body-gpu-check.mjs footing
npm run verify:lean
```

The [tests](../tests/biped-footing.test.js) print first load, peak and ankle position after one second. The [GPU check](../scripts/muscle-body-gpu-check.mjs) uses Playwright and Chromium.
