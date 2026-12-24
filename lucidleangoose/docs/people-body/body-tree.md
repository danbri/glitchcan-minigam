# The body of Ana as a tree of distance functions

24 December 2026. Code: `src/engine/ana/body-doc.js`, `suit-body.js` (`reshape`, `firstShapes`), `edit.js`. The head has the same system: `head-tree.md`. How the form is baked and measured: `sdf-body.md`.

## What is in the tree
The groups `trunk`, `leg` and `arm` of the document "Ana · head and body". Four kinds of node:

| Kind | Numbers | What it makes |
|---|---|---|
| outline | `girth0` to `girth8` | the outline of trunk, leg or arm along its axis |
| round-cone | `from`, `to`, `r1`, `r2`, `blend` | a limb part or a muscle with a soft join |
| mass | `at`, `radii`, `turn`, `blend` | an ellipsoid of flesh |
| relief | `at`, `radii`, `turn`, `height` | a soft bump or a groove on the skin |

More than 700 numbers can be changed. `tests/body-doc.test.js` checks that the document gives back the same form exactly, that each number changes the picture, and that a wrong value is refused.

## What an edit does now
- A change moves the corners of the cage (compute shader), so the skin follows at once. The blocks of stored distance between the corners stay as they were baked. A large change is therefore only near to the true form until the bake runs again (`scripts/sdf-body/`, about 11 minutes on a busy computer).
- The clothes do not follow an edit of the body.
- The parts of the body cannot yet be picked in the 3D view, only in the tree.
- The hands are a mesh. The toes have their own functions (`foot-form.js`, `foot-live.js`).

## Not done
Working out only the changed blocks again, as `foot-live.js` does for the toes; picking; the hands as functions; muscles, bones and fat as nodes of this tree (they are stored fields of their own).
