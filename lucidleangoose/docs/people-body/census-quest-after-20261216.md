# Census 2026-12-16 · commit 2b7b28cb

**Counts are exact and device-independent. Columns with * are software times (SwiftShader, loaded VM): relative only.**

| Scenario | Tier | Canvas | Passes | Pixel passes | Screen draws (px) | Shadow Mtexels | Draws (main) | Triangles (main) | Field batches / inst. | Field frag./px | Field steps/px | Shape evals/px | Upload KB | Readbacks | Gov. MB | GPU tex/buf MB | Heap MB | CPU ms* | Alloc KB* |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cw-street | quest | 480x300 | 6 | 3.56 | 5 (3.31) | 0 | 74 (55) | 784957 (740047) | 5 / 5 | 0.2 | 1.02 | 3.97 | 880 | 1 | 37.3 | 70.9/73.1 | 193.5 | - | - |
| titan-market-day | quest | 480x300 | 6 | 3.56 | 5 (3.31) | 0 | 70 (55) | 630651 (610591) | 3 / 3 | 0.02 | 0.08 | 0.15 | 166 | 1 | 5 | 18.5/20.8 | 76 | - | - |

## Over budget

- cw-street [quest]: triangles 784957 > 750000 (known: street view: layers outside the drawn controller (characters, buildings, wharf detail))
- cw-street [quest]: upload_kb 880 > 512 (known: instance re-upload of culled street batches on each eye move)
