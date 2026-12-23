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

## Rules
- Animals: natural anatomy, as in a field guide.
- Human adults: the life drawing standard in one-platform.md.
- Human children and teenagers: always clothed, in every view, with no switch. Age is a fixed input and each result is checked against it.
- Data only from sources that this session may read, with the licence recorded. Invented individuals, never a copy of a real person.
- Open-weight models can sort, label and check pictures or give ideas for surfaces. They are not a source of anatomy. Check each licence first.
