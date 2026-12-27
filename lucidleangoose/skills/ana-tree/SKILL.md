---
name: ana-tree
description: Edit or extend the SDF tree of Ana (#ana in lucidleangoose/) in the shared editors - her head as a Lucid document (src/engine/ana/head-doc.js, edit.js, head-pick.js, ana-stage.js), field dialects for documents that another evaluator draws, marks and taps on shapes, and her entry in the Anatomy panel (src/engine/ana/anatomy.js). Use it when ana-head.json gets new fields or kinds of shape, when a new character with its own evaluator must open in the Node editor or Live edit panel, when an edit does not show in the picture, or before you show forces or lines of action of her muscles. Also the entity registry (src/entities.js): one way in to anatomy, layers, nodes and WebMCP tools for every character (Squibb, fox, Crumble, Ana), and pictures of a character with capture_view. Use it when you add a character or an agent tool for one.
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
- What the editor lists (names, texts, needs, views) is the table `shape-parts.js`; do not write a name of a part or a figure into the panels. Plan for one document of the whole body: `docs/people-body/one-document.md`.
- After a bake of the body run all tests: bones through the skin, the neck join and the legs depend on it.

## Anatomy panel
- Show only what the solver has. The default actuator pairs have no attachment sites. In the routed model use the actual path origins and guides. The dance solver gives no load.
- The angle of a hinge comes from the turns of two links (`hingeAngles`). Shoulders go past 90 degrees, so there are two solutions; take the one inside the limits.
- `overlay: true` in `registerAnatomy` is for a world with its own renderer: the panel draws lines only, and makes no inner field.

## One way in for every character
Table, tool names and examples: [entity-tools.md](../../docs/people-body/entity-tools.md).
- `src/entities.js` is the only list of characters. The Anatomy sheet, the long-press card and the tools ask it. Do not look for a character in `world.anatomy` or `world.controls` in new code.
- A new character with anatomy, steering or `world.character` is in the list by itself. If its tree has no owner there, add the case to `treeOwner()`. A character with abilities of its own gives an object in `world.entities` (example: `engine/ana/entity.js`): `at`, `frame(part, shape)`, `parts`, `figure`, `state()`, `steer(args)`, `moves(args)`.
- `steer(args)` checks all arguments before it does the first one, and it calls the same functions as the buttons.
- A tool never goes round a lock. What changes the screen of the person needs `move_view`. The underwear rule is in `resolveFigure()`; a second path that draws a person must use it too. Tests: `tests/entity-tools.test.js` (one runs with `SHIPPED=1` in a process of its own, because the rule reads the build).
- A layer change by a tool goes in the history of the compositor (`compositor.record({ undo, redo })`), or undo misses it.
- `compositor.still()` draws one picture from another camera at another size (`stage.still`). It changes shared state and puts it back in the same task, before the next frame. Do not put an `await` between the change and the return. A look for one picture cannot change the layers of a person: her pipelines for them can load late.

## Lessons
- A comparison of a generated tree with a template gives better messages than a list of checks, and it finds a missing shape too.
- Test the angles against the numbers of the solver, not against your own formula. This found a link without an end.
- A narrow number field needs a short number, and the whole number when a person edits it. Give the whole number to the drag as its start, or a drag loses digits.

## Body in words and tape measures

The panel "Design the body" (`src/design-panel.js`, `src/engine/ana/design.js`, `src/engine/characters/body-design.js`, `body-tape.js`) solves the numbers of `skinShapes()` from girths. Record and limits: `docs/people-body/body-design.md`.

- `reshape()` moves the corners of the cage. With another body all corners must move (bit 32 of the parts in `suit-body.js`); check arms and legs in a picture, not only the numbers.
- `muscle` must not change neck, wrists or ankles: head, hands and feet join there. The tests hold this.
- A design is `world.character.rebase(shapes)` when the editor is loaded, so that the limits of the tree start from the designed body.

## Multiple resident actors

See [Estuary Hall](../../docs/estuary-hall.md) for a WebGPU cast using the shared muscle solver. Reuse the solver's published body layout to populate one GPU palette for all views. Keep the authored clothed mesh and the 17 physical links in the same rest frame. After changing the bind or axis convention run `node scripts/estuary-check.mjs 1440`, the browser check and Lake. Use the harness for readback, never the live pose loop. To test a failed grasp run `node scripts/estuary-check.mjs 960 --interrupt`. The same drive should miss when a crosswind disturbs the approach. Always retarget the hand skin before reducing the palette. Keep the right index, middle group and thumb bound to 5, 6 and 7 and source the object's transform from the solver's loose things. Check digits and fruit in close-up as well as joint registration. This binding has resting hair and face, three contact digits and no learned task policy. Use the full Ana actor when those layers are needed.

For a new task, test the second request after changing the object. The controller must inspect position, velocity, stance and grip on the device. A button sends one request. Only measured opposing contact and lift justify reporting a grip. Compare a clean counter attempt with release and retry, fruit already on the floor, an obstructed step and an early gust. Measure ankle travel and quiet stopping as well as absence of falls. Use `node scripts/estuary-aisle.mjs` for an isolated JS baseline, then `node scripts/estuary-check.mjs 2040 --retry --walk` and `node scripts/estuary-check.mjs 1920 --floor-apple --walk --calm`. See [the trial record](../../docs/estuary-intent.md) for the exact Lean guard, earlier failure, remaining checks and limits on transfer from dance.

For measured environments run `node scripts/estuary-check.mjs 0 --table` and [read the tabletop limits](../../docs/estuary-intent.md#tabletop-experiment). A clear path through air says nothing about available support. Check both the oriented footprint and the moving body's clearance at the proposed landing. Account for capture error at the actor's scale. Test a live change with the same outstanding request, including removal of the obstruction. Never count a refusal as a successful crawl or a completed reach.

## Routed Ana muscles · 27 December 2026

Read [the work audit and rejected midpoint trial](../../docs/people-body/ana-work.md). The experimental Balance task has `solver=paths` (reference with a per-step audit) and `solver=paths-gpu` (shader, pending browser parity). These are branch options. The ordinary solver and other tasks still use their previous mechanisms.

- Every voluntary moment must come from tension times the signed lever of a named path. A request from a policy or user is input to recruitment. Never add the unachievable remainder to the joint. Leave the camera-facing head transform disabled in strict mode.
- [Mechanical SDF](../../src/engine/characters/muscle-body/osteology.js) stores mm in a link frame. Mirror +Z for the other side. Attachment seeds fit to that field, guides only redirect a path. Do not treat baked voxels as individually named muscles. The display signal flows only from the actuators to older tissue art.
- Test signed derivatives, a single-muscle intervention, a joint torque fault, and a no-strength fall after each change. Account for any push, gravity, energy stored or returned by tissue and contacts, and both positive and net integration errors. Run the Lake and GPU checks in the record. Do not claim numerical passivity from a rational identity.
- Geckospeach reads the maxillary volume and opening from `ana/sinuses.js` on the experimental route. Keep [the full speech notices](../../../third_party/geckospeach/README.md) with the files. The results use one-dimensional acoustics. Keep the Glassvoice reference distinct from imported software.
