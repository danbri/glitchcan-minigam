---
name: ana-tree
description: Edit or extend the SDF tree of Ana (#ana in lucidleangoose/) in the shared editors - her head as a Lucid document (src/engine/ana/head-doc.js, edit.js, head-pick.js, ana-stage.js), field dialects for documents that another evaluator draws, marks and taps on shapes, and her entry in the Anatomy panel (src/engine/ana/anatomy.js). Use it when ana-head.json gets new fields or kinds of shape, when a new character with its own evaluator must open in the Node editor or Live edit panel, when an edit does not show in the picture, or before you show forces or lines of action of her muscles. Also the measured cost of a preview for the baked body.
---

# The SDF tree of Ana

Record with addresses, tests and measurements: [head-tree.md](../../docs/people-body/head-tree.md).

## Rules
- Do not make a new editor. A character needs `world.character` with `anatomy.lucidDocument`, `getGraph` and `setGraph`; then the Node editor, the Live edit panel, the API and undo work.
- `setGraph` must keep the document that it gets. The editors compare it by identity to see that another program changed it.
- A new field in `ana-head.json` must get a place in `items()` in `head-doc.js`, or stay in `base`. The first test fails when a field is lost.
- A document that the generic compiler cannot draw exactly needs a dialect (`field-dialects.js`), not a second-best translation. The head has cuts in the middle of its order and its own soft join for each shape.
- Only values may change without a new pipeline. The number of shapes and bumps is in the shader.
- The marks are a uniform (`look.mark`), so a choice in the editor costs one small write.
- The picture in the editor is the canvas of the page, moved into the dialog (`ana-stage.js`). So the shared gestures work, and there is no new pointer code.
- The tree has the head, the toes and the body (`body-doc.js`, record `docs/people-body/body-tree.md`). A body edit moves the corners of the cage. The baked bricks stay until the full bake (`scripts/sdf-body/cage.mjs`), so check a change of more than a few mm after a bake.
- After a bake of the body run all tests: bones through the skin, the neck join and the legs depend on it.

## Anatomy panel
- Show only what the solver has. Her muscles have no ends, so no line of action. The dance solver gives no load.
- The angle of a hinge comes from the turns of two links (`hingeAngles`). Shoulders go past 90 degrees, so there are two solutions; take the one inside the limits.
- `overlay: true` in `registerAnatomy` is for a world with its own renderer: the panel draws lines only, and makes no inner field.

## Lessons
- A comparison of a generated tree with a template gives better messages than a list of checks, and it finds a missing shape too.
- Test the angles against the numbers of the solver, not against your own formula. This found a link without an end.
- A narrow number field needs a short number, and the whole number when a person edits it. Give the whole number to the drag as its start, or a drag loses digits.
