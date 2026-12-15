# Crumble makeover, 2026-12-15: concepts, four build rounds, no commit of the model

Status: **not shipped.** The parliament found showstoppers in every round (Rule 6
readings that a typical viewer would see). The step that the brief gives for this
case is step 6: commit only the concepts, captures, reviews and this document, and
say plainly what is wrong. The live Crumble in the worlds is not changed. The engine
is not changed. All candidate code is in a patch (see section 7).

Owner's words that started this work, in order: "Crumble, sdf or mesh or splat or
whatever, is terribly modeled, animated, textured, drawn. We can do better!"; "reminds
me still of the awfully modeled mechanic in the otherwise transcendent Grim Fandango";
"wtf that is ugly and looks a fake Vagina Monologues tshirt / georgia okeefe parody";
"Give it a fresh makeover. We have no legacy commitment to this bad model." During the
work: "clean mesh of 30–50k triangles - wtf this is sdf" (so Crumble stays a live SDF
character), and about the live model on a phone: "Crumb stil looks like leather ice
cream."

## 0. Owner direction (2026-12-15): concept C, with hair and an anatomical body

The owner looked at the concept sheet ([owner-crumble-concepts-pick-c-20261215.png](img/owner-crumble-concepts-pick-c-20261215.png),
the same sheet as `crumble/makeover/captures/concepts-sheet.jpg`) and wrote, verbatim:

> Bottom row promising
>
> Add scrubby grubby swirly short hair in perlin turing patterns, model subcutaneous bone muscle fat sinew so flesh
> bulges as ot moves, each material dofferent weight voscosity densoty and constrained to bone systeem with physics.
> Movement is by muscleccontractoon!!!

Owner, 2026-12-15, verbatim: "Crumble os the apey thing" and "I am in charge. Ffs. Characters that look like people
or apes or doplhins aren't mere copies if we pull it off. Nobody told you it can never be realistic." So Crumble may be
fully realistic, a realistic ape included. A real-animal reading is not a fault and not a Rule 6 showstopper. Only a
named fictional character owned by someone else is out.

Owner, 2026-12-15, verbatim: "I did not ever even ask you to deploy parliament test method in these sessions so dont
suddenly start acting like it is highest power." The ABCD parliament is not a gate for Lucid Goose characters. The
owner judges the look; agents check their own captures, measure the cost and ship.

The bottom row is concept C (the broad knuckle-walker with a glow on its back). The parliament had rejected it (B 30,
C 2/10; readings: a nipple disc, no head, a gorilla). The owner's choice overrides the concept choice of section 2;
Rule 6 still applies to the build.

**Built and shipped:** concept C as a muscle-driven SDF ape with hair, replacing the old Crumble in the worlds. See
[crumble-c-anatomy-20261215.md](crumble-c-anatomy-20261215.md) (anatomy, hair, captures, cost against the old model).

## 1. What is wrong (plain statement)

1. **Identity.** Each round removed some unwanted readings and the parliament found
   new ones. The figure always fell into a stock archetype: generic yeti (concepts,
   build 4), teddy bear (builds 1 and 2), lamb or puppy (build 3), sloth (concepts,
   build 4). A crest that was meant to be the signature read as a horn, an onion top,
   a rooster comb, a crown, or fingers.
2. **Colour zones do not reach the image.** The darker back and limbs are authored as
   buried ellipsoids that blend paint, not shape (no mass behind the shoulders). In the
   renders the back is the same oat as the belly (build 4, Agent B, confirmed by D).
   The paint weight of a buried egg in a smooth union is too small at the surface. A
   colour gradient needs a different method (for example a paint ramp along a bone axis
   in the plush shader), not a buried egg.
3. **Paws and feet** carry a separate darker colour with a step at the wrist and ankle.
   C reads them as mittens and slippers on a costume (typical viewer).
4. **Cost.** At near range the candidate costs 2.5 to 3.6 times the old Crumble in the
   SDF fields pass (section 5). The cost does not come from the number of primitives
   (the far level costs almost the same at near range), from the step budget, or from
   the plush shading (each tested). The likely cause is overdraw of the large
   actor-aligned region boxes: every multi-primitive region with an ellipsoid first
   gets an actor-aligned box, and the march writes depth, so there is no early depth
   test. This is not verified with a GPU profiler.

## 2. Concepts (step 1)

Three block-outs in the live field renderer, rest and pose, front, side, three-quarter
(`scripts/fields/crumble-concepts.mjs`, output in `docs/crumble/makeover/concepts/`).

| id | concept | parliament |
|---|---|---|
| model-1 (A) | tall pear of cream fur, small low head, long arms, short legs, round lantern on a cord over the chest | DO NOT COMMIT. C (Rule 6, typical): generic or Monsters Inc yeti, sloth mask face. B 72, C 6/10 |
| model-2 (B) | slender tall walker under a long shaggy mantle, small round face under a fringe, lantern on a staff | DO NOT COMMIT. Cousin Itt, sheet ghost, peanut costume. B 36, C 3/10 |
| model-3 (C) | broad low knuckle-walker, small head forward of huge shoulders, round glow in the fur of the back | DO NOT COMMIT. Chest disc read as a nipple, headless, gorilla. B 30, C 2/10 |

Choice (Agent D): build on model-1, because its showstoppers are about identity and can
be fixed by a redesign of features; it already reads as a friendly giant with an object
glow at the right scale. Take model-2's carried lantern so the glow moves off the
sternum. Sheet: [concepts-sheet.jpg](crumble/makeover/captures/concepts-sheet.jpg).

## 3. Build rounds (steps 2 to 4)

Method: a live SDF character, no rebake. Ellipsoids, tapers, tori and one sweep on a
small skeleton (joint names as in the shared character module draft: pelvis, chest,
neck, head, l/r shoulder, elbow, wrist, hip, knee, ankle, toe), posed every frame by
`crumblePose` (planted-foot quintic gait, two-bone leg IK, forward-kinematics arms,
five gestures chosen by a hash in 8.5 s slots, a pendulum lantern). A new plush finish
(finish 9) and a character light mode (env 4, sun and sky from `sun-sky.js` `lightAt`,
a moon key at night, the lantern as a point light). Fur: normal perturbation from a
value-noise lock field in the frame of the region's first ellipsoid (so the fur moves
with the bone), two AO samples from the field, and an inward displacement in close-ups
only. Two levels of detail chosen by height on screen.

| round | captures | verdict | showstoppers (Rule 6 unless noted) |
|---|---|---|---|
| build 1 | [views](crumble/makeover/captures/build1-views.jpg), [close, pose, walk](crumble/makeover/captures/build1-close-pose-walk.jpg) | DO NOT COMMIT, B 66 | mantle as backpack or knobs; costume or onesie; gorilla; lantern as volleyball; teddy or hamster face; bowl cut |
| build 2 | [views](crumble/makeover/captures/build2-views.jpg), [close, pose, walk](crumble/makeover/captures/build2-close-pose-walk.jpg) | DO NOT COMMIT, B 58, C 4/10 | back reads as backpack or shell; generic teddy (B and C) |
| build 3 | [views](crumble/makeover/captures/build3-views.jpg), [close, pose, walk](crumble/makeover/captures/build3-close-pose-walk.jpg) | DO NOT COMMIT, B 63, C 4/10 | mascot costume head (chin rim); rooster comb crest; sleepy or smug lids (A); lamb or puppy |
| build 4 | [views](crumble/makeover/captures/build4-views.jpg), [close, pose, walk](crumble/makeover/captures/build4-close-pose-walk.jpg) | DO NOT COMMIT, B 52, C 3/10 | generic yeti (B, C); crest as comb, crown or fingers (A, B, C); sloth face (B, C); costume paws (C); nappy or buttocks (C) |

What was fixed and stayed fixed: no slits, folds or openings on the front; the glow is
a round paper lantern carried in the hand and never reads as anatomy; no mass behind the
shoulders after build 3; the free hand stays at the side of the thigh in the walk (build
4); head and body are one blended surface in build 4 (no chin rim).

Full reports (A blind, B informed, C sceptic, D moderator, with timings):
`docs/crumble/makeover/reviews/`. The runner is
`docs/crumble/makeover/parliament.sh` (headless agents with the Read tool only; the
model comes from the `PARL_MODEL` variable). Wall time per round: A, B and C in
parallel 50 to 86 s, the full round 93 to 143 s.

## 4. Next design attempt (what the reviews ask for)

The D report of build 4 lists the P0 items. The most important lessons:
- Make the colour zones render before the next review: a two-tone value split (darker
  back, crown, outer limbs; light face and belly) is the cheapest way out of "generic
  white yeti". Use a paint gradient in the shader, not buried eggs.
- Paws and feet as a darker gradient of the limb colour, no step at the wrist or ankle.
- A distinct head mass with a soft neck dip, a slight muzzle, no ring around the eye.
- Any crest must have fur breakup and a hue far from the paws; a smooth lobed mass reads
  as a comb, crown or fingers.
- Lift the rump: pull the lower torso egg forward and lengthen the legs.
- Check each change with a quick blind A/C pass on four shots before a full round.

## 5. Costs (measured, SwiftShader, not a device)

Studio harness `scripts/crumble-studio.mjs`, 960x600, fov 60, walking pose, 9 frames,
`?gputime=split` lines from the field stage, median of the SDF fields pass. Before: the
live Crumble at 67f9468b (110 primitives, 34 regions). After: build 4 candidate (near
level 62 primitives in 10 regions; far level 44 in 10).

| distance | before | after | ratio |
|---|---|---|---|
| near, 30 m (near level) | 3813.7 ms | 13541.1 ms (11623.4 ms after the fur bound fix, 5 frames) | 3.0 to 3.6 |
| mid, 80 m (far level, as the world selects it) | 792.7 ms | 1057.6 ms | 1.33 |
| mid, 80 m (near level) | 792.7 ms | 1306.6 ms | 1.65 |
| far, 250 m (far level) | 97.0 ms | 151.7 ms | 1.56 |

CPU encode and submit: 4 to 6 ms median both before and after (SwiftShader page).
Bench (`scripts/bench.mjs --only crumble --variants plain`) before: frame median
4833 ms, 69 draws, 2.04 M vertices. No bench after: the worlds are not changed.

Quest estimate: a relative statement only. If the old Crumble's field pass fits the
Quest budget at near range, this candidate needs about three times that, which is not
acceptable at 72 to 90 Hz. Mid and far are 1.3 to 1.6 times. Do not ship this structure
without a fix for the near cost (tighter oriented boxes for multi-primitive regions, or
an early depth test path, or half-resolution marching for characters).

Experiments that did **not** help (each measured at 480x300, noise about ±30 % while
reviews ran in parallel): skipping far ellipsoids in the smooth-union loop (an exact
test; no gain because SIMD lanes run the branch together), removing the fur normal and
AO, cutting the step budget from 78 to 40. Cutting 13 small primitives saved 15 to 20 %.

Fur displacement bound (in the patch): the displaced field d + 0.16·fur·h has a
Lipschitz bound 1 + 0.84·fur (value noise with smoothstep slope 1.5 per cell and lock
frequencies of norm 3.47, so |∇h| ≤ 5.2), so a step of (d + 0.16·fur·h)/(1 + 0.84·fur)
cannot cross the surface. This is the argument of `step_keeps_sign` in
`lean/March.lean` with that constant; it is **not** a Lean-proved theorem.

## 6. What is not verified

- Quest, a real GPU, and the WebGL2 fallback: nothing ran there.
- The in-world look in the London worlds, Lite mode and a phone: only the studio
  harness was used (with a grey ground plane and the engine's sky).
- Night lighting: the env 4 night path (moon key, brighter lantern) was written but not
  reviewed by the parliament.
- The cause of the near cost (section 1, item 4) is an inference, not a profile.

## 7. Files

- `docs/crumble/makeover/candidate-build4-20261215.patch`: all candidate code against
  the base of this commit (field script, pose, world wiring with two levels of detail,
  `field-character.js`, the plush finish and env 4 in `field-shader.js`, the
  `field-gpu.js` hook, the studio harness, the concept script, tests). Apply it with
  `git apply` in `lucidleangoose/` and run `node scripts/fields/crumble.mjs` to rebuild
  `public/wildlife/crumble.json`, `.sexpr` and `crumble-far.json`. With the patch the
  full test suite passes at build 4 (698 tests, 0 fail; the far-level test now asks
  for fewer than 0.75 times the near primitives).
- `docs/crumble/makeover/concepts/*.json`: the concept fields (they use the plush
  finish, so they render only with the patch).
- `docs/crumble/makeover/captures/`: JPG sheets of the concepts and the four rounds.
- `docs/crumble/makeover/reviews/`: the parliament reports.
- Character module: when `src/engine/characters/` lands, the joint names of
  `crumblePose` already match its draft; move the gait and the IK onto its motion
  interface and keep only the field document and the gesture table here.
