# Ana's face close up: practice and changes (2026-12-24)

Reason: in close pictures the face looked like a doll and like plastic. The owner said that the bumps were not the cause.
Branch: `wip/worldly`. Code: `src/engine/ana/skin.js`, `light.js`, `docs/studies/faces/head.js`, `lash-line.js`.

## Causes and corrections

| Sign | Cause here | Correction |
|---|---|---|
| Plastic or painted rubber | one weak shine, no reflection of the room | two lobes (roughness x 1.3 and x 0.72, mixed by oil) for both lamps, and the room in the skin |
| Plaster | pores shaded the scattered light | two normals: `n1` (pores x 0.55) for light under the skin, `n2` (pores x 1.9 more) for the shine only |
| Same pores everywhere | no mask | most beside the nose, almost none on forehead and lids |
| One flat colour | few zones | forehead yellower, nose, ears and lips redder, jaw cooler; pigment patches halved |
| Second pale ring round the iris | cornea depth was not 0 at the iris edge | depth goes to 0 at the edge; narrow dark ring; edge to white in about 1 mm |
| Flat white of the eye | wide pink patches | thin bent vessels (ridges of two noises), most in the corners |
| Orange lid rim | light through thin skin was added at the lid edge | no such light on the rim; darker pink |
| Lower lashes float | roots 0.3 mm out, and up to 0.6 mm more | 0.12 mm out (`SET` in `scripts/lash-line.mjs`), and at most 0.2 mm more |
| Lashes like a comb | equal spacing, length and bend | groups of 1 to 5, different length, lean and curl |

## Checked and not changed

- Height of the upper lid: the edge is 3.2 mm above the middle of the eye and covers the top of the iris. A lower lid would look sleepy.
- Direction of the eyes: both lines of sight meet the target with 0 mm error at 0.35, 0.75 and 4 m (`scripts/measure-gaze.mjs`).
  Each pupil points 4 degrees outward from the line of sight, as in real eyes.

## Sources

Read here: arXiv 2611.14451 (skin in real time; searched for its skin model only), arXiv 2607.04230 (strand hair; searched only).
Found by search, pages not all readable from this container: Epic Subsurface Profile (two lobes and a mix), GPU Gems 3 chapter 14.
The lobe values above were already in `docs/studies/faces/skin.js`; the zone and pore values were set by eye on our pictures.
No source gave costs for phones.

## Open

- Hairline and brows: branch `wip/ana-hair-natural`.
- `tests/ana-hair.test.js` fails on this branch (single hairs from the left: 10.5 % too dark). Cause not known yet.
- Cost of this version against the live build: not measured yet. The version before the new shine was about 4 to 5 % slower (CPU, software rendering).
- The formulas of the new shine have no Lean proof yet.
