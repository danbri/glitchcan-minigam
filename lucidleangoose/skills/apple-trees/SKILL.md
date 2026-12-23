---
name: apple-trees
description: Work on the old apple trees of Ana's orchard in Lucid Goose (lucidleangoose/) - src/engine/apple-tree.js (growth by cycles in plain JavaScript - light from a shade grid, bud fate, pipe model, bending by the weight of fruit, a pruner, spurs, leaves, fruit, boughs that carry an apple to a wished place) and src/worlds/orchard-trees.js (corners in 36 bytes, four levels of detail, WGSL for bark, leaves and skin of the fruit, wind and the pull of a hand in the vertex shader, no alpha test). Use it to change the habit, the crop or the look, to place fruit in reach of a figure, to put the trees into another scene, to repair a trunk like a post, bark like a giraffe, twigs like thorns or fruit like drums, to hold the triangle budget, or to make another fruit tree the same way.
---

# Old apple trees

The record with sources, numbers and faults: [docs/orchard-trees.md](../../docs/orchard-trees.md). Read "What failed" there before you change the habit.

## Look at it first

1. `node --test tests/apple-tree.test.js` in `lucidleangoose/`.
2. `node scripts/orchard-trees-pictures.mjs <folder> four,bough,crotch,row 4 1280 960` draws the real WGSL in software WebGPU. Views: `tree`, `back`, `four` (4 m), `bough` (1 m), `fruit`, `high`, `trunk`, `crotch`, `ana`, `row` (30 m), `orchard`. The third number is the seed.
3. Look at the picture, not at the numbers. A tree can pass each test and still look like sticks.

## Which value changes what

| You see | Change | In |
|---|---|---|
| Crown too dense or too empty | shade of a leaf (0.11 and 0.07 in `shine`), chance of side shoots (0.235), cut in the shade (0.27) | `growAppleTree` |
| Boughs do not arch | `STIFF`, the weight of fruit in `load` (0.06 kg for each node), the largest turn in `sag` | `growAppleTree` |
| Wood too thick or too thin | `GAIN`: cross-section that one unit of leaves adds in a cycle. The radii come from the sum of the cross-sections | `growAppleTree` |
| Trunk reads as a post | the limit 1.12 on the cross-section of the trunk against its limbs; `shape` (oval, flutes, burrs, graft, feet of the roots) | both files |
| Limbs look stuck on | the first three rings of a limb (`bare` in `addWood`): they start inside the trunk, low down | `addWood` |
| Leaves like confetti | leaves must sit on spurs and shoots. Never put a leaf at a random place. Fewer leaves need larger leaves: size times 1 / sqrt(share) | `addLeaves` |
| Bark like the coat of a giraffe | all cracks equal in depth and width. `barkHeight` closes a part of them with a second noise | `treesWGSL` |

## Rules

- One seed gives one tree. Each new use of random numbers changes all that comes after it, so the tests use properties and not stored trees.
- `wishes` are places for the centre of an apple. A group nearer together than 0.27 m gets one limb. The limb comes from behind the fruit, seen from the person at the origin. Move the trunk with `at`, not the person.
- `spaces` are capsules with no wood and no leaves. Give the place where the person stands and the line from the camera to the face.
- A turned or mirrored form needs `relight` with the sun in its own frame. Without it the light side of the crown is wrong.
- The wind values start at zero where a bough or a shoot starts. A value that starts higher tears the bough from its limb.
- A leaf has no alpha test and no `discard`. Four triangles are enough from 1.6 m, two from further away.
- Draw the `still` part into a stored picture when the scene has one. Draw the `near` part in each picture: it has the wind and the pull of the hand.
- `patch` is a reserved word in WGSL.

## Another fruit tree

Change the bud fate first: a pear has steep limbs and few that hang (smaller weight of fruit, narrower angles in the first limbs), a cherry carries its spurs in whorls on long bare wood, a plum has thin crossing shoots. Then the leaf (`BLADE`, its width) and the fruit (`fruitPoint`). Do not start with the colour.
