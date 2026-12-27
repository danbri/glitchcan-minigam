# The finished clothes mesh of Ana in a data file

State: 23 December 2026. Two branches: `wip/clothes-mesh` on `wip/pace` with the present clothes, and `wip/clothes-mesh-d` on `wip/ana-d-speed` with the fitted clothes of build D (this one). Checked in Node only: no picture and no GPU check yet.

## Why
`figure()` (`docs/studies/rummage/figure.js`) makes the clothes mesh from the source mesh: new sleeves, cuffs, belt, hems, the closed shirt, the cut between the garments and the hands. The app did this work at each load, and again at each change between body 2 (push, dance, bin) and body 3 (hands). It ran on the main thread, so the picture stopped.
In build D `fitClothes()` came after it.
The result is the same each time. `scripts/garments/mesh-file.mjs` now does the work one time and writes `public/characters/ana-clothes-mesh.bin`. The study pages still use `figure()`.

## Time
Node on a shared machine, three new processes for each way. The picture of the clothes is not counted: a browser decodes it outside the main thread. Not measured in a browser or on a phone.

| | Before, ms | With the file, ms |
|---|---|---|
| Load | 850, 916, 992 | 80, 87, 90 |
| First change to the hands task | 742, 755, 768 | 13, 15, 26 |
| Change back | 717, 752, 773 | 13, 16, 17 |

The same with the fitted clothes of build D:

| | Before, ms | With the file, ms |
|---|---|---|
| Load | 1039, 1163, 1236 | 86, 98, 109 |
| First change to the hands task | 858, 872, 921 | 13, 19, 21 |
| Change back | 879, 889, 897 | 9, 21, 47 |

The change to the hands also places the watch again (7 to 13 ms) and fills the buffer of the points; this did not change.

## Size
| | kB |
|---|---|
| Before: `heath-human-F.bin` and `hand-F.bin` | 850 + 301 |
| Now: `ana-clothes-mesh.bin` | 758 with the first clothes, 770 with the fitted ones, 757 without the old head and hair (`wip/shirt-hole`), 773 with breath, swing and contact patches (`wip/hem`); of them the picture of the clothes 359 |

The app keeps the old files and `ana-clothes-fit.bin` for the case that the joints of a solver change; it does not fetch them for the normal bodies.

## The file
Compressed with gzip. A header in JSON has the number of points, the lists of triangles, the joints of the two bodies and the place of each array. Whole numbers are stored as the difference from the one before.

| Array | Stored as | Largest difference from the computed mesh |
|---|---|---|
| Places | 16 bits, steps of 0.03 mm | 0.028 mm allowed |
| Normals | 8 bits | 0.4 degrees allowed |
| Weights | 16 bits | 0.000008 allowed |
| Bones, garment number, dye, distance to the hem, triangles | as they are | none |
| `way`: breath and share of the swing (4 numbers for each point); `meet`: patches for the contact of hem and turn-ups | 8 bits; 16 bits, steps of 0.05 mm | none |

Body 3 differs in 4,925 points of the hands and forearms and in the direction of 3 triangles. Only these are stored a second time.

## Rules
1. After a change of the clothes (also after `bake.py`), the hands or `figure.js`: `node scripts/garments/mesh-file.mjs` (Node, about 3 seconds, no browser). `tests/clothes-mesh.test.js` fails until then.
2. The file belongs to Ana and to the joints of the two bodies. For other joints or another person `clothesMesh()` calls `figure()` and `fitClothes()`, so the picture stays right, but the wait comes back.
3. The colour of the shirt patches comes from the picture. The script reads the picture with the decoder that Playwright brings. A browser can decode it with a difference of one or two steps of 255.
