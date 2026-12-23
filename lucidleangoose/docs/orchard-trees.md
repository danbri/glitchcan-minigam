# Old apple trees for Ana's orchard · 23 December 2026

The owner said on 23 December 2026 that the design of the trees in Ana's orchard is wrong, and that good generative growth models exist for trees, apples included. The trees of that day ([orchard-grove.js](../src/worlds/orchard-grove.js), function `tree`) are seven straight tubes at random angles from one point, with random twigs and sprays of leaves. This record is about their replacement: trees that grow.

- Growth: [src/engine/apple-tree.js](../src/engine/apple-tree.js). Plain JavaScript, no DOM, the same tree for the same seed.
- Corners, levels of detail, WGSL, wind: [src/worlds/orchard-trees.js](../src/worlds/orchard-trees.js).
- Tests: `node --test tests/apple-tree.test.js`. Pictures: `CUT=1 node scripts/orchard-trees-pictures.mjs <folder> tree,four,bough,leaf,row`.
- How to change the habit: [skills/apple-trees/SKILL.md](../skills/apple-trees/SKILL.md).

![One tree from 4 m](img/orchard-trees/tree.jpg)
![The limbs from 4 m, long lens](img/orchard-trees/four.jpg)
![A bough from 1 m](img/orchard-trees/bough.jpg)
![Leaves and fruit from 0.5 m](img/orchard-trees/leaf.jpg)
![The rows from 30 m](img/orchard-trees/row.jpg)

The pictures come from the script, in software WebGPU, with a plain ground and a plain sky. They are not pictures of the app. In them the shader cuts the edge of all leaves (`CUT=1`).

## Sources

All code is new, written from the papers. No code was copied, and no GPL code was used.

| Source | What we took |
|---|---|
| E. Costes, C. Smith, M. Renton, Y. Guédon, P. Prusinkiewicz, C. Godin, *MAppleT: simulation of apple tree development using mixed stochastic and biomechanical models*, Functional Plant Biology 35, 2008, 936–950. [Page](https://algorithmicbotany.org/papers/mapplet.fpb2008.html) | The habit: growth in cycles, an end bud that becomes a flower so that a side bud goes on at an angle, boughs that bend under their fruit and keep a part of the bend |
| W. Palubicki, K. Horel, S. Longay, A. Runions, B. Lane, R. Měch, P. Prusinkiewicz, *Self-organizing tree models for image synthesis*, SIGGRAPH 2009. [Page](https://algorithmicbotany.org/papers/selforg.sig2009.html) | Shade in a grid that is handed down from leaf to leaf, buds that grow with the light, branches in deep shade that die |
| A. Runions, B. Lane, P. Prusinkiewicz, *Modeling trees with a space colonization algorithm*, 2007. [Paper](https://algorithmicbotany.org/papers/colonization.egwnp2007.pdf) | Not used for the growth. It fills a crown well, but it knows no years, so it gives no spurs, no old and young wood and no bend. The idea that a crown has an outer form stays, as a limit on the length of the shoots |
| Shinozaki and others, *A quantitative analysis of plant form: the pipe model theory*, 1964 | The cross-section of a branch is the sum of the cross-sections that its leaves need |
| mulberry32, public domain | Random numbers from a seed |

## How a tree grows

Thirteen cycles of about two years each. A grower has left a clean trunk of 0.8 to 1.3 m, with a lean of 3 to 8 degrees, and three or four limbs. In each cycle:

1. **Light.** Each leafy node puts shade into cells of 0.2 m. The shade goes down layer by layer and becomes wider.
2. **Ends.** The end of a shoot goes on, longer in good light and shorter at the edge of the crown. In most cycles the end was a flower, so the wood goes on at an angle of 17 to 54 degrees. This makes old limbs crooked.
3. **Side shoots** near the ends of the wood of the last cycle, 2/5 of a turn apart. On the back of old boughs, water shoots stand up. The pruner takes most of them. Those of the last cycle still stand.
4. **Wood.** Each leafy node adds cross-section to all the wood below it. The wood never becomes thinner, so the radius holds the history.
5. **Weight.** Wood and fruit bend each piece: turn = moment × length / (E × I), with E = 6 GPa for green wood. A part of the bend stays. The end of the shoot then turns up to the light. After some cycles this gives the arch.
6. **Winter.** The pruner keeps the middle open, the crown above 0.8 to 1.05 m and below its height, and the base of the limbs clean. Small wood in deep shade dies. Each cut of a thicker limb leaves a scar.

Then spurs on wood of two years and more, rosettes of 5 to 9 leaves on the spurs, leaves at each 2.5 cm of the new shoots, and apples on a part of the spurs: one (52 %), two (34 %) or three (14 %) in a place, 55 to 80 mm across, more where the sun comes in, none on steep thin shoots. Each branch has its own share of the crop, so that some are full and some are empty. Each tree carries one sort of apple. The leaves of a spur with fruit hang more, so that they cover a part of the apple.

### Fruit at a wished place

`wishes` is a list of places for the centre of an apple. Places nearer together than 0.27 m are one group. A group gets a limb of 5 to 7 cm across that starts on thick wood behind the fruit, seen from the person at the origin, and comes over the fruit in a crooked bow. From there a short branch goes to each apple. The free spaces (the person, the line to the face, the way of the hand) are checked for each piece.

The result gives for each wished apple what the learned picking needs: `at` (end of the branch), `root` (thick end), `stalk`, `r` and `stiff` (N/m, from the sum over the pieces of the branch as a beam, held between 71 and 1,324, the range of her practice).

## Corners and shading

- Wood: tubes with 3 to 17 sides. The number of sides follows the radius, and rings with different numbers are joined. The trunk is oval, with flutes that turn slowly round, burrs, a swollen graft at 0.17 m and feet of the roots. A limb starts low inside the trunk and comes out of it at a small angle.
- Leaves: 14 triangles near the person (with a stalk and a lower midrib), then 6, 4 and 3, and 2 for the leaves inside the crown and for the trees behind 15 m. The blade is an oval, 5 to 9 cm long, widest a little below the middle, with a short point. The corners lie outside of the oval, and in the near part the shader cuts the true edge with its fine teeth (`leafMask`). The two halves are folded along the midrib, the point bends down, dark above, pale and matt below, light through the blade against the sun.
- Inside the crown (less than 0.64 of the light) the leaves are drawn 1.3 times as long, so that the crown is dense with fewer triangles.
- Fruit: `applePoint` of [apple.js](../src/engine/apple.js), a little rounder and with deeper hollows. Red on the side of the sun and green to yellow in the shade, soft streaks, small pale spots, a matt bloom in places, brown in the hollow of the stalk, and the dry flower below.
- Bark: small flat plates at different heights with soft shade in the gaps, lichen on the upper side and on the side away from the sun, red-brown and smooth on young wood. All in WGSL, no picture files.
- The share of the sun and of the open sky comes from the shade grid of the growth, so that a tree outside of the shadow map also has a light side and a dark middle.
- Wind: four numbers for each corner. How far it goes with its bough and with its shoot, and the phase of each. Each starts at zero where the bough or the shoot starts. A leaf also flutters. Two pictures at different times differ in the near part only.
- Pull: a hand that moves an apple moves its branch, with the bent line of a beam that is held at its thick end.

## Use in a scene

```js
import { orchardTrees, orchardTreesAway, nearValues, plain, CORNER, treesWGSL, nearWGSL, castWGSL, nearCastWGSL } from './orchard-trees.js'
const trees = orchardTrees([[x, z, near, tall], ...], { sun })   // the first tree carries the wished fruit
// or: await orchardTreesAway(list, options), the same in a worker
trees.still   // { vertices, indices, count, triangles }: all that can go into a stored picture. Corners in 36 bytes, layout CORNER. still.first: indices of the first tree, which come first
trees.near    // the wished boughs with their leaves and fruit, for each picture. 30,000 triangles or fewer
trees.limbs   // [[x, y, z, radius], ...] of thick wood of the near trees
trees.fruit   // the wished apples: at, centre, r, stalk, root, stiff
```

- Shortest way, with the shader that the scene has: `plain(trees.still)` and, with the option `wished: 'none'` or `'tree'`, `plain(trees.near)`. Twelve numbers for each corner: place, normal, colour as on a screen, material (1 bark, 2 leaf, 3 apple), share of open sky, share of the sun.
- With the shader of this module: put `treesWGSL` after the WGSL of [light.js](../src/engine/ana/light.js). In the fragment function call `treeStep(i)` first, then `treeSurface(i, step, v)` and `treeLight(surface, v, sunColour)`. It gives the light of the sun and of the sky apart, so that a shadow can still take the first one away. `treeSun(i)` is the share of the sun outside of the shadow map.
- `nearValues(trees)` fills the uniform of the near part: `at(time)`, `hang(k, pull)` for an apple on its branch, `place(k, centre, turn, stalkEnd, pull)` for an apple that a solver moves.

## Numbers

All with the list of 27 trees of the place `orchard`, seed 4, at 23 December 2026.

| Part | Triangles |
|---|---|
| Her tree (level 0), with the near part | 115,891 |
| 3 trees within 7 m (level 1) | 53,236 |
| 9 trees within 15 m (level 2) | 38,221 |
| 14 trees behind (level 3) | 17,814 |
| Together | 225,162: still 205,419, near 19,743 |
| The trees before (`orchard-grove.js`), measured in the same way | 227,896 |

- Leaves 40,731, apples 1,510. Corners 288,676. Buffers for corners and triangles 13.1 MB.
- Seeds 1 to 8 stay below 227,500 together and 27,600 near.
- Source: `apple-tree.js` 35.2 kB (12.6 kB with gzip), `orchard-trees.js` 47.7 kB (17.8 kB with gzip). No picture files, no data files.

**Time**, Node on one of 4 cores of a machine that other work used too (load 8 to 12):

| | First call | After some calls, least of 12 |
|---|---|---|
| Growth of the 7 different trees | 441 to 521 ms | 69 ms |
| Growth and corners of the 27 trees | 1,081 to 1,380 ms | 319 ms |

The first call is over the wanted 300 ms on this machine, because the code is not yet compiled well by the engine. So the page uses `orchardTreesAway`: a worker does all the work, and the page stays free. Measured in Chromium on the same machine: 560 ms until the trees are there, and the page never stops for more than 7 ms. The result is the same as on the page, byte for byte. The other way was a file with the grown trees (places in 0.5 mm, radii, light, spurs, fruit): 491 kB, 327 kB with gzip, 283 kB with brotli. It takes away the growth only, not the corners, and it must be loaded. The worker is better.

**Leaf outline.** The question was if a card of two triangles that the shader cuts is cheaper than an outline of corners. Software WebGPU, 640 × 480 with four samples, her tree from 4 m, 2 × 8 pictures, CPU time of all browser processes for one picture:

| Leaves | Triangles in all | CPU time for a picture |
|---|---|---|
| Outline of corners, cut in the near part only | 225,162 | 5.95 and 5.87 s |
| The same, cut in all leaves | 225,162 | 5.95 and 5.92 s |
| Cards of two triangles, cut in all leaves | 173,225 | 6.24 and 6.23 s |

A card covers 1.41 times the area of the oval, the outlines 0.75 to 1.02 times. So the card pays for points that it throws away, and it is 5 to 6 % slower here in spite of fewer triangles. This is software on a CPU. It says nothing sure about a Quest or a phone, where a cut in the shader can also cost the early depth test. Decision: outlines of corners for all leaves, the cut for the near part, and for the first tree only where a stored picture rests.

## What failed

- **Too much wood.** The first version had 13,000 to 18,000 nodes for one tree and a crown like a hedge. More shade for each leaf, fewer side shoots and a harder cut in the shade gave 2,000 to 6,000.
- **Young limbs lay on the ground.** They carried a full crop from the first cycle. The crop now starts in cycle 2 and is full in cycle 8.
- **Wished apples hung on strings.** A branch that was grown from the nearest twig to the apple is long and thin. Now a limb comes from behind first.
- **The trunk was a post.** It was thicker than the sum of its limbs, because it remembered limbs that the pruner had taken, and it had no lean. Its cross-section is now at most 1.12 times that of its limbs.
- **The limbs were stuck on.** The trunk ended as a flat cylinder, and the limbs came out of its top. Now they start low inside the trunk.
- **Bark like worms, then like a giraffe.** Lines of equal noise look like worms. Cells with equal cracks look like a giraffe. Now a second noise closes a part of the cracks, and long splits go along the wood.
- **Lichen like paint.** Bright orange spots everywhere. Now fewer, and not bright.
- **Fruit like drums.** Six sides and three rows with a flat top. The top is now one point.
- **An apple with a branch through it.** The check looked at the ends of the pieces of wood only. Now it looks at the whole piece.
- **Leaves like kites.** Four corners with straight lines between them read as shards from 2 to 6 m. Now the outline follows an oval, and simple leaves are only inside the crown and far away.
- **Apples like beads on a stick.** The spurs of the steep young shoots carried fruit too. Fruit now needs wood of two years and more that is not a steep thin shoot.
- **Bark like a comic.** Each gap between the plates was one dark line of one width. Now the gap is soft, its width changes, and the plates differ in height.
- **Slow.** Small lists for each leaf cost most of the time (2.7 s for all trees on a busy machine). One flat table of numbers for the leaves and no `Math.hypot` in the loops helped most.

## Not done

- The place `orchard` of the app takes these trees on the branch `wip/orchard-place`. This record does not cover the app.
- No hollow trunk, no prop under a heavy bough.
- No check on a phone or on a real GPU.
