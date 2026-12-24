# One document for the whole body

2026-12-24. The owner asked if the avatar still has a purely generic data model as in the old `lucid/` tests, "or is it glued together with a pile of js?". Answer: head yes, body no. This is the state, what changed today, and the plan.

## State

| Part | Data or code | File |
| --- | --- | --- |
| Head and neck, 43 shapes, lids, mouth, bumps | data; the editor tree is this file in another order | `public/characters/ana-head.json`, `head-doc.js` |
| Body, measurements | data | `ANA_BODY` in `skin-shapes.js` |
| Body, shapes made from the measurements | **code**, 40 kB | `skin-shapes.js` |
| Body in the picture | stored distances, 4 mm cells, made from the shapes | `ana-skin.bin`, `scripts/sdf-body/cage.mjs` |
| Join of head and body | data, three numbers | `HEAD_JOIN` in `body-joins.js` |
| Parts in the editor: names, texts, needs, views | data since today | `src/engine/ana/shape-parts.js` |
| Heights of belt, hems, shoes; three shaders | **code**, made for one figure | `suit-body.js`, `outfit-wgsl.js`, `feet.js` |

## Changed on 2026-12-24

- **Neck.** The bake took the neck from the mesh head, 423 mm round. The head from distance functions has a neck of 320 to 350 mm, as designed. So two different necks met at a line. Now `cage.py` reads the neck from `ana-head.json`, the same file as the picture. From 14 to 40 mm over the line the two agree to 3.5 mm or less all round (`tests/neck-join.test.js`). The head pass mixes the two distances over 11 to 42 mm, so there is one surface.
- **Slope at the join.** The stored body has cells of 4 mm. A slope read over 0.06 mm shows the cells as blocks; the head pass reads it over 3 mm there, as the body pass does.
- **Points along jaw, ear and nose.** Three causes: a ray along the jaw used all its steps before the neck (the background showed); the relief and the picture size came from a neighbour point on another surface.
- **Lips in an expression.** The colours lay on the head at rest, so the corner of a smile went out of the lips. 56 points of the muscle face carry the colours now (`face-marks.js`, `tests/face-marks.test.js`).
- **Lips and nose.** Less gloss, and a lip colour that ends about 1 mm nearer the middle: the picture looked like filled lips.
- **Hair.** Lank because each lock pulled its strands together by 0.78 over 14 mm. Now 0.42 over 10 mm, more waves, more single hairs. A thicker layer (2.4 cm) fails the movement check, 3 cm leaves the stored field and locks fly away; more volume at the crown (0.22) fails the edge check when she looks up.
- **Editor.** No name of a figure and no name of a part in `person-panel.js`, `ana-stage.js` and `main.js`; a world gives `figure`, `shapeParts` and `firstPart`.

## Plan

1. Write the output of `skinShapes()` for Ana as a document in the scene format of the head tree: groups for trunk, arm, leg, foot; a shape, its bones, its soft join. Check: the distance of the document and of the code agree to 0.01 mm at 100,000 points.
2. The bake reads this document. Then `skin-shapes.js` is only a tool that makes a first document from measurements, for a new person.
3. The neck becomes a node: `join` with two children (head, trunk) and the numbers of `HEAD_JOIN`.
4. Belt, hems and shoe heights go into the document as named heights. The shaders get them as numbers.
5. The editor changes shapes in the document; the cage follows at once as now, and a bake in a worker replaces the stored distances.
6. The crow (`tetrapods`) is the second figure on the same path. If it needs code with its name in it, the model is not generic yet.

Open: the shadow of the head is still that of the mesh head, which has the wider neck. `suit` and `underwear` were not baked again; the neck of neither is in the picture.
