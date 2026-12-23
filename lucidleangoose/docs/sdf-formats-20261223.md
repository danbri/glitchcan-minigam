# The SDF formats compared: what can change live, and what the file does by itself

2026-12-23. The owner wants to compare the SDF formats of the project by two questions:
- **Interactivity:** what can a person or an agent change while the model is on the screen, and how fast does the picture follow?
- **Autonomy** (our reading, to be confirmed): how much does the model do from its own file, with no other code and no author: move, sense, keep its limits, let an agent edit it?

Numbers: `node scripts/sdf-format-bench.mjs`. One core of a loaded cloud machine, Node 22, medians. Compare them with each other only. They are times of the CPU part, not frame rates.

## The formats

| Format | Where | One number, live | Add or remove a shape, live | Pose | What it does from its own file |
|---|---|---|---|---|---|
| Lucid scene (JSON or s-expression) | `lucid/scenes`, `src/engine/lucid.js`, `gpu-lucid.js` | yes, a uniform | new shader text | expressions of time and parameters | of 72 examples in the app 27 use time, 8 have a rig, 6 have physics |
| Portable graph | `SDF.md`, `sdf-graph.js` | yes | new shader text; at most 192 nodes | transforms from outside | nothing |
| Edit list on the GPU | `lucid/core/sdf-editlist.js`, `sdf-vm.js`, `lucid/bear.html` | yes, a buffer | yes, a buffer: no new shader | parameters, then the changed blocks are made again | herd and feed parameters only |
| Creature document | `public/dragon`, `public/wildlife`, `field-program.js` | yes, only changed regions go to the GPU | yes: the document is compiled again on the CPU, shapes are data in buffers | channels: expressions of senses and joints | channels, limits of parameters, reactions (Squibb), physics (Squibb, Crumble) |
| Fixed tree with its own shader | Ana's head, `ana/head-doc.js` | yes, one buffer | **no** | 23 face movements and 6 poses, moved by other code | nothing |
| Stored blocks and a cage | Ana's skin, muscles, bones, organs, `suit-body.js` | **no**: a bake | **no**: a bake | tetrahedra carry the blocks | nothing |

## Numbers

| Format | Model | Shapes | Size | Compressed | Start | One number changed | One distance |
|---|---|---:|---:|---:|---:|---:|---:|
| Portable graph | Pip | 28 | 2.2 kB | 0.6 kB | 0.75 ms | 0.16 ms | 5.7 µs |
| Creature document | Fox | 96 | 20 kB of text | 3.5 kB | 7.6 ms | 0.10 ms | 14 µs |
| Creature document | Gull | 125 | 22 kB of text | 3.7 kB | 8.2 ms | 0.29 ms | 17 µs |
| Creature document | Squibb | 1,285 | 127 kB of text | 20 kB | 38 ms | 0.06 ms | 50 µs |
| Fixed tree | Ana's head | 102 | 32 kB of text, 310 kB of JSON | 93 kB (JSON, with movements) | 0.7 ms | 5.8 ms (with the full check of the document) | not measured |
| Stored blocks and cage | Ana's skin | 2,545 blocks, 2,649 points | 2,077 kB | 1,129 kB | 8.8 ms to unpack | 45 to 260 ms for one part, 2.0 s for all (C program, from `people-body/head-tree.md`) | not measured |

- The lists of Fox, Gull and Squibb as text are 55 to 320 times smaller after compression than the stored skin of Ana.
- Squibb has the most shapes and the fastest change of a number, because only the region that the number touches is computed again.
- The stored form costs the same to draw however many shapes made it. That is why the body uses it: her form has a long list of outlines, and to evaluate it at each step of each ray is probably too slow for a phone (not measured).

## What follows

1. **Ana is the most detailed model and the least interactive one.** Nobody can change her body on the page. Her source is a list of numbers (`scripts/sdf-body/shapes.mjs`), but the app gets only the result.
2. **The creature document is the best source format we have:** small, readable, editable by a person and by an agent, with undo, limits and movement rules in the file.
3. **Stored blocks are the best form to draw a heavy body.** So they should be a cache made on the device from the document, not a separate format.

## Proposed experiment, not started

One part of Ana's body (the foot, which has faults now) as a creature document. A compute step on the GPU makes only the changed blocks again, in the same layout as `ana-skin.bin`. Drag a number and the foot changes on the page.
Measure, on a real phone and here: time from the drag to the picture, frame time before and after, size of the download, and the largest distance from the C bake (limit 0.1 mm).
If this works for one part, the 1.1 MB skin file can go, and a new body is a new list of numbers.

## Not known yet
- Formats outside the project. FastSDF: a web search on 2026-12-23 found no source of that name, so it needs a link from the owner. There is no common exchange format for distance fields that we know of; a [Khronos forum thread](https://community.khronos.org/t/signed-distance-field-representation-of-geometry-extension/109575) discusses a glTF extension for stored grids.
- Frame times on a real phone for each format.
