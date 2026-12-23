---
name: apple-trees
description: Work on the old apple trees of Ana's orchard in Lucid Goose (lucidleangoose/) - src/engine/apple-tree.js (growth by cycles in plain JavaScript - light from a shade grid, bud fate, pipe model, bending by the weight of fruit, a pruner, spurs, leaves, fruit, boughs that carry an apple to a wished place) and src/worlds/orchard-trees.js (corners in 36 bytes, four levels of detail, WGSL for bark, leaves and skin of the fruit, wind and the pull of a hand in the vertex shader, a worker). Use it to change the habit, the crop or the look, to place fruit in reach of a figure, to put the trees into another scene, to repair a trunk like a post, bark like a giraffe, twigs like thorns or fruit like drums, to hold the triangle budget, or to make another fruit tree the same way.
---

# Old apple trees

The record with sources, numbers and faults: [docs/orchard-trees.md](../../docs/orchard-trees.md). Read "What failed" there before you change the habit.

## Look at it first

1. `node --test tests/apple-tree.test.js` in `lucidleangoose/`.
2. `node scripts/orchard-trees-pictures.mjs <folder> four,bough,crotch,row 4 1280 960` draws the real WGSL in software WebGPU. Views: `tree`, `back`, `four` (4 m), `bough` (1 m), `leaf`, `fruit`, `high`, `trunk`, `crotch`, `ana`, `row` (30 m), `orchard`. The third number is the seed. `CUT=1` lets the shader cut the leaves of the still part too, `FRAMES=7` prints the time of a picture, `TIME=1.3` moves the wind, `LIST='[[x,z,near,tall],...]'` gives other places.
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
| Leaves like kites or shards | the outline: `EDGE` (places at the edge) and `leafWide` (the oval; the same function is in WGSL). The outline lies outside of the oval, so that `leafMask` can cut the true edge with its teeth | both parts of `orchard-trees.js` |
| Sky shows through the crown | leaves inside the crown (`INSIDE`: share of the light below 0.64) are drawn larger and simpler. Take the triangles from the far trees (`away`, `last`) | `addLeaves` |
| Apples like beads on a stick | fruit only on spurs of two years and more, not on steep thin shoots; `bears` gives each branch its own share | `growAppleTree` |
| Bark like the coat of a giraffe, or dark lines as in a comic | the gap between plates must be soft and of different widths, and the colour may fall to 0.74 only. Let `open` make the shade | `barkHeight`, `barkOf` |

## Rules

- One seed gives one tree. Each new use of random numbers changes all that comes after it, so the tests use properties and not stored trees.
- `wishes` are places for the centre of an apple. A group nearer together than 0.27 m gets one limb. The limb comes from behind the fruit, seen from the person at the origin. Move the trunk with `at`, not the person.
- `spaces` are capsules with no wood and no leaves. Give the place where the person stands and the line from the camera to the face.
- A turned or mirrored form needs `relight` with the sun in its own frame. Without it the light side of the crown is wrong.
- The wind values start at zero where a bough or a shoot starts. A value that starts higher tears the bough from its limb.
- The leaves of the far trees have no cut in the shader. `leafMask` is for the near part, and for the first tree (`still.first` indices) where the machine can pay for it.
- The crop and the leaves must stay below 227,900 triangles in all (still and near). The test holds this for one seed: look at `stats` when you change the seed.
- In a page call `orchardTreesAway`: the trees grow in a worker. A stored file of the grown trees is larger than the code that grows them and saves little time.
- Draw the `still` part into a stored picture when the scene has one. Draw the `near` part in each picture: it has the wind and the pull of the hand.
- `patch` is a reserved word in WGSL.

## Another fruit tree

Change the bud fate first: a pear has steep limbs and few that hang (smaller weight of fruit, narrower angles in the first limbs), a cherry carries its spurs in whorls on long bare wood, a plum has thin crossing shoots. Then the leaf (`leafWide`, `EDGE`, its size in `leafTable`) and the fruit (`fruitPoint`). Do not start with the colour.
