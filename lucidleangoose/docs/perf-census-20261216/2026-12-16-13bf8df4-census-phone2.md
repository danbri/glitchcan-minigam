# Census 2026-12-16 · commit 13bf8df4

**Counts are exact and device-independent. Columns with * are software times (SwiftShader, loaded VM): relative only.**

| Scenario | Tier | Canvas | Passes | Pixel passes | Screen draws (px) | Shadow Mtexels | Draws (main) | Triangles (main) | Field batches / inst. | Field frag./px | Field steps/px | Shape evals/px | Upload KB | Readbacks | Gov. MB | GPU tex/buf MB | Heap MB | CPU ms* | Alloc KB* |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cw-street | phone | 480x300 | 6 | 3.56 | 5 (3.31) | 0 | 73 (56) | 794027 (713156) | 4 / 4 | 0.12 | 0.66 | 2.84 | 5412 | 1 | 39.6 | 70.9/73.1 | 178.8 | - | - |
| moglob-aerial | phone | 480x300 | 6 | 3.56 | 5 (3.31) | 0 | 84 (62) | 626112 (582910) | 3 / 3 | 0 | 0 | 0 | 3593 | 1 | 43 | 71.1/77.9 | 202.8 | - | - |

## Over budget

- cw-street [phone]: triangles 794027 > 750000
- cw-street [phone]: upload_kb 5412 > 512
- moglob-aerial [phone]: upload_kb 3593 > 512
