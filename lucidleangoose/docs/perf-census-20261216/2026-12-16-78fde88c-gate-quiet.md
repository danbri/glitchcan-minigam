# Census 2026-12-16 · commit 78fde88c

**Counts are exact and device-independent. Columns with * are software times (SwiftShader, loaded VM): relative only.**

| Scenario | Tier | Canvas | Passes | Pixel passes | Screen draws (px) | Shadow Mtexels | Draws (main) | Triangles (main) | Field batches / inst. | Field frag./px | Field steps/px | Shape evals/px | Upload KB | Readbacks | Gov. MB | GPU tex/buf MB | Heap MB | CPU ms* | Alloc KB* |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cw-street | quest | 480x300 | 6 | 3.56 | 5 (3.31) | 0 | 75 (55) | 785591 (740663) | 5 / 5 | 0.21 | 1.07 | 4.16 | 857 | 1 | 37.2 | 70.9/72.7 | 185.5 | - | - |
| moglob-aerial | quest | 480x300 | 6 | 3.56 | 5 (3.31) | 0 | 88 (66) | 600072 (556822) | 3 / 3 | 0 | 0 | 0.01 | 762 | 1 | 43.6 | 71.2/76.9 | 199.1 | - | - |

## Over budget

- cw-street [quest]: triangles 785591 > 750000
- cw-street [quest]: upload_kb 857 > 512 (known: instance re-upload of culled street batches on each eye move)
- moglob-aerial [quest]: upload_kb 762 > 512
