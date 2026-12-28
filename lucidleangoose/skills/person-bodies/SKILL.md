---
name: person-bodies
description: Make, change or combine whole bodies in Lucid Goose (lucidleangoose/) - Ana at 33 first, then more adults, primates and other mammals. Covers the body as the base with garments as separate objects, the order of layers from bones to skin, the volume of tetrahedra wrapped round bones, muscles and organs (the Houdini 21 method), what each earlier tetrahedra attempt in this repository reached and where it failed (numbers), the tests a new volume must pass, bodies as named measurements plus a seed, adult measurements and weight, the life drawing standard and its gate, and the check that refuses an unclothed human body that is not clearly adult. Use it before you change the SDF body, the tissue volume, body measurements, garments that must fit another body, or plan a new species.
---
# Bodies of people and animals

State: 23 December 2026. Related skills: `body-layers` (bones, muscles, bakes, pictures, held files), `houdini-interop` (exchange with Houdini), `rummage` (the solver's body and its practice), `faces`.

## Rules
1. **The body is the base.** One skin from the scalp to the soles, with hands and toes. No garment is part of its shape, colour or data. A head and two hands with clothes between them is not a body: it cannot be combined, changed or dressed again.
2. **Garments are objects.** Each has its own rest shape, thickness, hems and material, and is fitted to a body by script. Smooth the garment, never the body.
3. **Order from inside to outside:** bones and joints; tendons and ligaments; muscles; brain and organs as simple closed volumes; one volume of tetrahedra round all of these; fat as a thickness in that volume; skin as its outer surface, with light scattered below it; hair; garments; things that are carried. Each is a node of the compositor.
4. **One rest shape and one coordinate frame** for skin, bones, muscles, tetrahedra and solver. A second version of a head or a body is an error.
5. **Another body needs no hand work.** If a step needs a person to move points for one body, the step is not finished.

## The unclothed body: life drawing standard
- Level of a life class or a classical sculpture. Natural weight, folds and asymmetry. Neutral poses, even light, whole figure or a part that teaches form.
- No explicit genital detail. Nothing sexual in pose, camera, text, motion or control. No likeness of a real person.
- Ana starts dressed. In anatomy views the adult figure uses an illustrated surface and each garment is optional. Public and development builds follow the same layer rules.
- **Gate:** the clay figure is judged first, face and body apart, then skin. The coordinator gives the approval; no agent adds a switch or commits a picture before that.
- **Check in the generator:** an unclothed human body needs age 25 or more AND measured proportions of the RESULT in the adult range (head to height, thirds of the face, shoulders, pelvis). Two adult parents do not prove an adult result. Children and teenagers are always clothed, in every view, with no switch.
- Animals: natural form as in a field guide. Limp falls are a fault for every species: muscles always have resting tone.

### What a complete normal body needs (23 December 2026)
- Compare with a reviewed source (medical text, measured survey) and write the source with the size. Take the plain style of an encyclopedia: name the part, give the size, make it.
- The largest faults are in the large forms, not in the small parts. Look first at the line from neck to shoulder, the armpit, the ankle and the hand.
- Forms smaller than two cells of the stored skin are exact functions on top of it, or bricks of 1 mm of their own (nipples, toes).
- Skin without marks reads as a doll. Give each person a list of moles, scars and uneven colour. Do not make the two sides equal.
- Fat is a normal layer of a healthy body. Show it in the cut and in the layer list, and give the next bodies clearly different amounts.
- After a change of the body skin, look at the face beside it (`faces.md`, "The rest face of Ana"): both have to be of the same person on the same day.
- Judge the form with numbers, sections, single parts and the grey suit. No picture of the bare body goes into the repository.

## Ana's numbers
- Age 33, height 1.763 m. 72 kg of body and 2 kg of clothes and shoes: the solver's 74 kg must not change, because all her practice depends on it.
- Target girths and their source: `docs/people-body/adult-measurements.md`. Sizes are named numbers in the body file, each with its source.
- Frozen girths (branch `wip/ana-body`, first set at 976cab69; now c0fad563, each within 3 mm), mm: neck 354, chest 955, waist 775, navel 910, hip 1060, thigh 642, knee 380, calf 381, ankle 228, upper arm 298, forearm 251, wrist 160; foot 262 long; 71.7 l. Table with the spread: `docs/people-body/sdf-body.md` on that branch.
- State: the coordinator accepted the clay as the base form on 23 December. That is not the approval for skin, the app or pictures in the repository. The later round (hands, shoulder line, knees, calves, toes) waits for a judgement. The head form at 33 comes from the owner of the face.
- Bones, with hands and toes, are inside the skin in 13 test poses. The blade and the collar bone follow one rule for bones, muscles and skin: `src/engine/characters/shoulder-blade.js` on that branch.
- Pelvis width is +2.0 sd because the table presses on the bone and we measure on the skin. The adult check refuses more than +2.6 sd there.
- Build E brings this form to the app as skin and underwear (branch `wip/ana-skin-e`). A grey plain suit stood there before; the owner took it out on 23 December 2026, so where a garment is away her skin fills the place.
- Fat under the skin, below the neck and without the hands: 13.5 l, 12.4 kg, measured from the skin to the first muscle or bone (`scripts/sdf-body/fat.mjs`). Thickness by region: `docs/people-body/body-sdf.md`, "Fat". Another body needs only this script again.
- A quiet breath: the skin gains 0.5 l (usual value, source open).
- Check for an adult: `src/engine/characters/adult-check.js` on that branch reads the measures of the finished skin, not the numbers that a parent or a parameter names.
- A skin that is right by eye can be wrong by weight. The first skin held only about 63 kg. Calculate the volume.
- The old clothes do not fit the fuller body (26 % of the shirt points and 47 % of the trouser points are inside it). That is the cost of clothes that are not fitted by script.

## Tetrahedra: what was tried before
Yes, the tetrahedral wrap was tried before. One earlier attempt covered most of Ana's body; the others were single muscles, a tongue or a cage for drawing. None was a finished wrap of a whole body.

| When | What | Result | Limit |
|---|---|---|---|
| 20 Dec | One muscle with fat, 1,296 tetrahedra, on the graphics chip. Two solvers: vertex block descent (VBD) and its augmented form (AVBD). `vbd.md`, `avbd.md` in `docs/people-body/` | No tetrahedron turned over in the tests. AVBD cut the depth of a pressed ball from 4.2 to 0.9 mm | Large local volume change: 0.51 to 1.55 of rest (VBD), 0.65 to 1.59 (AVBD). Muscle and fat share points, so nothing slides |
| 20 Dec | Deep calf muscle as a solid on a walking leg. `soleus.md` | Whole volume within 0.047 % of rest | Finer cells gave another answer. Kept as a study only |
| 22 Dec | Soft tongue on a jaw, `tonguegym/`. Six-sided cells, not tetrahedra; same solver family. Skill `tonguegym` | Runs with muscle pairs, contact and a volume rule | Not a body |
| 22 Dec (removed 24 Dec) | **First wrap of Ana's body**, neck to wrists and ankles: 27,302 tetrahedra, 5,223 points, XPBD in Rust, in a worker. `flesh.js`, `scripts/layers/tissue.py` | Skin follows bones and working muscles; 17.9 ms for each 1/60 s on the CPU of the container | 0.6 to 0.8 % of the tetrahedra turn over in large poses; volume 0.967 in a deep knee bend; no sliding skin; no head, hands, feet; outer shape and muscles from held files, not from Ana |
| 23 Dec | Cage of tetrahedra round head and neck, to carry a stored distance field. Skill `body-layers` | Works for drawing | Not physics |
| 23 Dec, in progress | **Second wrap**: made by script from Ana's own body file; one point moves at a time and no move may turn a tetrahedron over. `scripts/layers/volume.py`, `tissue/`, branch `wip/body-layers` (0e40336e) | No result yet | Wait for the frozen 72 kg skin before the final mesh |

### Why the first wrap was not enough
- **Its shape was not Ana's.** Tune the solver only on the right outer surface; the result does not carry over.
- **XPBD let cells turn over.** Corrections after each step did not reach zero. The rule must be in the step itself: refuse a move that makes a volume negative.
- **Total volume hides local faults.** Report the smallest and largest volume of a single cell, and the count of cells that turned over.
- **Muscles without a sliding border drag the skin.** Bones hold points; muscles and skin need a soft sheet between them, or contact that slides.
- **It was never shown to people**, because its source files are held. Check the licence and the source before the work, not after it.

## Judge a form in the app
- **A picture from an offline tool shows the data, not the app.** From 23 to 24 December 2026 the front of Ana's bare feet was missing on the live page in builds F and G. The form was judged with `scripts/sdf-body/foot-look.mjs`, which draws the stored file itself. In the app, the first 48 bytes of a uniform buffer (place and size of the box) were never sent, so nothing was drawn. No error appeared: zeros are valid numbers for WebGPU.
- **Each new form needs a picture from the built app** at the view where people see it, before the release and before a message that says it is live.
- **Checks since then:** `scripts/ana-feet-check.mjs <app folder>` looks at the colour of the picture where a line of sight meets each toe. `tests/foot-live.test.js` runs `createFeet()` with a false device and demands that each byte of each buffer is written. Use the same false device for a new form.

## Tests for a tissue volume
Poses: arm to 150 degrees, deep knee bend, trunk bend and twist, sitting, reach into the bin. For each pose report:
- cells that turned over: 0;
- volume of the whole, and smallest and largest cell;
- bones and muscles outside the skin, in mm;
- the same pose with plain skinning, side by side, with a cut view;
- time for each step, and the machine.
Then movement: muscles get thicker as they shorten; soft parts follow late, a little, and come to rest. Last: a second body with other measurements, with the same script and no hand work.

The solver of the joints decides the movement. The volume follows it and gives no force back at present: say so in each report. Do not claim that it equals the Houdini solver; the resemblance is the order of the layers and the wrap.

## After a change of the form

The files depend on each other. Make them in this order:

1. `node scripts/sdf-body/cage.mjs 34 suit`, then `skin`, then `underwear`
2. `node scripts/layers/body-bones.mjs`, then `node scripts/layers/chest-numbers.mjs` (discs of the spine for the breath)
3. `node scripts/layers/body-muscles-bake.mjs` (15 to 40 minutes)
4. `node scripts/sdf-body/fat.mjs`, `node scripts/sdf-body/measures.mjs`, `node scripts/garments/mesh-file.mjs`

Then run **all** tests: `node --test tests/*.test.js`. Do not choose them by name. On 23 December 2026 a release went out after a chosen list of 312 tests; `chest-numbers.mjs` had been forgotten, and `breathing.test.js`, which finds exactly that, was not in the list. The discs of the neck were up to 15 mm off for the breath of the skin. The complete run took 4.8 minutes on the shared computer with four cores. Three tests read files outside this folder: `drift-city/src`, `inklet/finkapp/apps`, `packages/finkgame`. In a part checkout they fail for that reason only.

## Branches that must not be merged
`wip/body-layers`, `wip/sdf-head` and `wip/ana-body` have held files in their history (reasons and sources: skill `body-layers`). A merge brings them to `master`, even if the last commit does not show them. Make one clean commit on `origin/master` with only the files that you need.
- Held, in all three: `lucidleangoose/public/characters/ana-flesh.bin`, `ana-head-sdf.bin`, `ana-head-sdf.bin.gz`, `ana-layers.bin`, `ana-layers-LICENCE.txt`.
- Also held, in `wip/sdf-head` and `wip/ana-body`: `lucidleangoose/docs/people-body/ana/layers-breakdown.jpg`.
- Not for a merge, for other reasons: `lucidleangoose/tests/body-layers.test.js` (belongs to the body layers and needs the held files), the change of the root `.gitignore`, and `__pycache__` files, of which two on `master` are deleted there.
- Check a new commit: `git show --stat --name-only <commit>` must show none of these.

## Who changes what
Skin and measurements: the SDF body. Inside and tetrahedra: the body layers. Face, hair and skin material: one owner, one head form for mesh, SDF and muscles. Garments: cloth. Nodes and app: the app. Freeze the outer girths, name the commit, and only then make the final tissue mesh and garments.

## Writing about this work
Describe a direction of the owner in plain words with its date. Do not quote the owner directly.
