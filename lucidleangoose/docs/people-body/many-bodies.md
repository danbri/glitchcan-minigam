# Many bodies: one generator for mammals

2026-12-23. State: agreed, not started. It starts after the SDF body of Ana works.

The owner: "We are going to generate 1000sxof models including all kinds of primates and mammals". Then, on the proposal below: "yes, start with those six animals after Ana's SDF body".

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
The owner, 23 December: "Ok but life drawing class -grade, plus biomechanics to keep from ragdoll indignities." This holds for every species, and both parts must pass.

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
- Human children and teenagers: always clothed, in every view, with no switch. Age is a fixed input and each result is checked against it.
- Data only from sources that this session may read, with the licence recorded. Invented individuals, never a copy of a real person.
- Open-weight models can sort, label and check pictures or give ideas for surfaces. They are not a source of anatomy. Check each licence first.

## Order of work (23 December)
1. Ana picks an apple in the orchard (`orchard-pick.md`, branch `wip/orchard-pick`).
2. Ana learns to fall well (`fall-well.md`, branch `wip/fall-well`). The owner: "yes, teach Ana to fall well after the orchard". The button "Muscles off" becomes "Faint", with low tone.
3. Ana's whole SDF body (branch `wip/sdf-head`, in parallel with 1 and 2).
4. The six animals.
