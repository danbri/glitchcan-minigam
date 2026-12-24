# Many bodies: one generator for mammals

2026-12-23. State: agreed, not started. It starts after the SDF body of Ana works.

Owner direction: thousands of models will follow, with all kinds of primates and other mammals. The six animals below start after Ana's SDF body (approved by the owner).

## Start condition
Ana's whole body is an SDF in `#ana` (skin at least, carried by her pose), with error against her shape and time for each picture written down. See [one-platform.md](../one-platform.md), "Ana becomes a signed distance field".

## The first six
Human (Ana), chimpanzee, slow loris, dog, horse, mouse. They differ in size (about 20 g to 500 kg), feet (sole, toes, hoof, grasping hands) and way of moving. The loris exists: `src/worlds/loris-body.js` on `src/engine/characters/tetrapod.js`.

## Method
1. One body plan for four-limbed animals: extend `tetrapod.js`, do not write a second one.
2. A table for each species: bone lengths, joint limits, muscle paths and strengths, mass, fat, fur, feet or hands. Each number has a source and a licence, or the mark "estimate".
3. Variation inside a species: age, sex, build, asymmetry, scars, coat. A seed gives the same individual each time.
4. SDF layers from the same parameters: skin, fat, muscle, bone. Fur and hair are special layers.
5. Checks by program: joint limits, mass, balance, no parts through each other, stands for 10 s.
6. Practice: one network for the family, then a short extra practice for each species.

## Pass rule for the first six
One generator, no code for a single species outside its table. Each animal stands for 10 s, takes a push that is scaled to its mass, and walks 10 body lengths without a fall. A person looks at each animal from near and far.

## Quality: life drawing grade, and no ragdolls
Owner condition, 23 December: life drawing quality, and biomechanics that prevent limp, undignified falls. This holds for every species, and both parts must pass.

**Form.** In plain clay, from 8 sides and in 5 poses (stand, sit or rest, reach, bend, walk), a person who draws from life finds the weight, the balance line, the bony points, the soft masses and the folds in the right places. Flesh flattens where it rests on something. No candy-wrapper joints, no equal left and right.

**Biomechanics.**
1. Joint limits that depend on each other (shoulder with elbow turn, hip with knee), and that become stiff before the end. No joint goes past its limit, also in a fall.
2. Muscles always have resting tone. Asleep or unconscious is a state with its own low tone, not "all muscles off".
3. A fall is an action: step, reach with the hands or forelegs, turn, protect the head, then roll and get up in the manner of the species.
4. No body part goes through another part or the ground by more than 3 mm, and soft tissue is pressed at the contact.
5. At rest the body finds a pose that it can hold with little effort. The comfort costs of Ana's bin skill are the start.
6. When the program sees a pose outside the limits, it stops the picture at the last good pose and writes a fault. It never shows the bad pose.

**Test.** 1,000 pushes and trips for each species: no joint past its limit, the head hits the ground hard in fewer than 1 % of the falls, and at the end the animal stands or lies in a natural pose. A person looks at 20 of them.

## Rules
- Animals: natural anatomy, as in a field guide.
- Human adults: the life drawing standard in one-platform.md.
- A body has its own skin and real garments. No grey stand-in fills a place where a garment is away (owner's decision, 23 December 2026). The underwear of adults is a garment as any other; only a shipped app fixes it.
- Human children and teenagers: always clothed, in every view, with no switch. Age is a fixed input and each result is checked against it.
- Data only from sources that this session may read, with the licence recorded. Invented individuals, never a copy of a real person.
- Open-weight models can sort, label and check pictures or give ideas for surfaces. They are not a source of anatomy. Check each licence first.

## Order of work (23 December)
1. Ana picks an apple in the orchard (`orchard-pick.md`, branch `wip/orchard-pick`).
2. Ana learns to fall well (`fall-well.md`, branch `wip/fall-well`). Approved by the owner, after the orchard. The button "Muscles off" becomes "Faint", with low tone.
   Then, in this order (owner request, 23 December):
   - **Stand up again.** After each fall she gets up by her own muscles: roll to the side or the front, hands and knees, one foot, stand. Today the button "Stand up" only starts her again in the standing pose. Test: 200 falls in all directions; she stands within 15 s in 95 % of them, with no joint past its limit.
   - **Fall against furniture.** First an armchair as simple solid shapes (seat, back, two arms, legs) with soft surfaces that yield; the visible armchair can be any mesh. She can fall into it, against its arm or over it, and slide down. The chair can move or tip. Test: no body part deeper than 3 mm in a hard surface; cushions press in and come back; she holds on with the hands where she can. Then sit down and stand up on purpose. The wrap of tetrahedra flattens the flesh at the contact.
   - **Hair on the floor and on furniture.** Hair must lie on the floor, the shoulders and a chair, and not go through them. Test: she lies on the back, the side and the front; no strand deeper than 3 mm.
3. Ana's whole SDF body (branch `wip/sdf-head`, in parallel with 1 and 2).
4. The six animals.

## One method for all bodies (24 December 2026)

The owner asked if the code for skin and fat is too human for apes, monkeys, crows and invented beings. It is.

- **General now:** the wrap of tetrahedra and its solver as a method (muscles, organs), stored distance bricks, the shell of prisms, the two-step drawing and the net.
- **Human now:** skin and fat do not go with the tetrahedra. `suit-body.js` moves them with formulas for one trunk, two arms and two legs (`ARCS`, `group & 3`), and its shaders have the heights of the neck and the wrist. `tissue-bind.js` has a list of limb names.
- **Order of the change:**
  1. Cut ends are planes in the body file, for each part of the body. No height in a shader.
  2. The outer surface of the tetrahedra carries skin and fat. The formulas for limbs go away. Compare the form and the time with the present way before the change goes live.
  3. A skeleton is a tree of joints with any number of limbs; a part belongs to a joint of that tree.
  4. Test: a second body with a different plan, by the same script and with no hand work. Proposal: a crow (wing, beak), then the six animals of the list.
- **Rule from now on:** a new line of shader code for a body does not name a part of a human body. If it needs a place, the place comes from the body file.


### One carrier for all layers

The wrap of tetrahedra becomes the one carrier of skin, fat, muscles and organs, and cloth rests on its outer faces (the owner asked for this again on 24 December 2026, together with faster clear cloth).

- **Now:** skin and fat on prisms with limb formulas, muscles on cells moved by the tetrahedra, cloth on its own mesh. Extra steps keep them apart (`skin-join.js`: 2,400 of 23,500 cpu with skin at 60 %, software GPU).
- **First step:** the outer faces of the tetrahedra give the places of the corners of the skin prisms, beside the present way (a switch for tests only). Compare the poses of `body-sdf.md`: distance between the two forms, folds, time.
- **Known limits:** it ends at neck and wrists; one node across the fold of knee and hip; the solver runs in a worker and can be one or two pictures late.
- **After it:** a net of triangles from the stored distance of muscles and organs for far views (10,195 cells of 16 mm for each side; about 97,000 triangles with steps of 8 mm, 470,000 with 4 mm).
