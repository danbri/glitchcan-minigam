# Census 2026-12-16 · commit 6ab84111

**Counts are exact and device-independent. Columns with * are software times (SwiftShader, loaded VM): relative only.**

| Scenario | Tier | Canvas | Passes | Pixel passes | Screen draws (px) | Shadow Mtexels | Draws (main) | Triangles (main) | Field batches / inst. | Field frag./px | Field steps/px | Shape evals/px | Upload KB | Readbacks | Gov. MB | GPU tex/buf MB | Heap MB | CPU ms* | Alloc KB* |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cw-street | phone | 480x300 | 6 | 3.56 | 5 (3.31) | 0 | 75 (57) | 740400 (695526) | 4 / 4 | 0.12 | 0.66 | 2.88 | 4186 | 1 | 39.2 | 70.9/73.5 | 180.7 | - | - |

## Over budget

- cw-street [phone]: upload_kb 4186 > 512
