# Ana’s neck and shoulder join · 29 December 2026

The visible ridge at the left base of the neck in Skin involved two independently fitted surfaces. A common 12 mm limit for wrist and neck fitting left some neck vertices at the width of the original face mesh. On startup the reshaped trunk could also pull the skin cage off the shared collar. The muscles use a different field.

The mesh now meets the stored distance field on sections parallel to the inclined join. The fit preserves height above that join. The body and the head overlap by 11 mm. Above that, the fitted section blends back to the mesh along the sides and nape. The transition ends sooner under the jaw. The WebGPU skin cage also tapers the projection onto the trunk near the neck. The outer shoulders can still follow the moving arms. Both copies of every vertex at a texture seam receive the same fit and normal.

## Verification

- Run `node tests/body-joins.test.js` to check the resting face against `ana-skin.bin`. In the 11 mm overlap, all 114 sampled skin vertices fit within 0.011 mm. Of 301 vertices up to 40 mm above the seam, the worst distance on the left was 4.54 mm and on the right 5.97 mm. The old result on the left reached the 16 mm limit of the stored field. Above the overlap the surface deliberately returns to the face mesh.
- Run `node scripts/ana-neck-webgpu.mjs` to test the actual placement shader on both the reference and startup designs. With tissue movement and breathing at rest, 23 central rear points stayed at their assigned positions. Their normal directions changed by less than 2°. The test excludes the moving outer shoulder.
- Run `node scripts/ana-hand-webgpu.mjs <studio-build> <output> star --neck --active` to capture the back of the neck with hair hidden. Check the recorded joint, muscle and link data before comparing views. The captures below used Chromium with SwiftShader. No handset or physical GPU was available for this comparison.

| Previous preview | Revised join |
|---|---|
| ![Previous rear neck in Star stretch](ana/9819273e/previous.png) | ![Same pose after refitting the neck](ana/9819273e/revised.png) |

These checks cover the surface join. They do not validate the anatomy of the neck or the shoulder mechanism. The public preview retains its prior controller. The suit, skin and underwear asset signatures in `tests/suit-body.test.js` already differed from master at `02d7e7cb1` and still need investigation.

The matched Star stretch shows a continuous contour at the left neck base. There is still a jagged colour boundary at the hairline with hair hidden. The raised contours further out on the shoulders were not the target of this change.
