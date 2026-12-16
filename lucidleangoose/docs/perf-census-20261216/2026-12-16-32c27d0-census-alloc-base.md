# Census 2026-12-16 · commit 32c27d0

**Counts are exact and device-independent. Columns with * are software times (SwiftShader, loaded VM): relative only.**

| Scenario | Tier | Canvas | Passes | Pixel passes | Screen draws (px) | Shadow Mtexels | Draws (main) | Triangles (main) | Field batches / inst. | Field frag./px | Field steps/px | Shape evals/px | Upload KB | Readbacks | Gov. MB | GPU tex/buf MB | Heap MB | CPU ms* | Alloc KB* |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cw-street | quest | 480x300 | 6 | 3.56 | 5 (3.31) | 0 | 74 (55) | 783809 (739243) | 5 / 5 | 0.25 | 1.17 | 4.32 | 851 | 1 | 37.7 | 70.9/74.1 | 191.3 | 296.87 | 6549.7 |
| moglob-aerial | quest | 480x300 | 6 | 3.56 | 5 (3.31) | 0 | 85 (63) | 599147 (555945) | 3 / 3 | 0 | 0 | 0.02 | 973 | 1 | 43.6 | 71.2/75.5 | 203 | 124.1 | 9276.2 |
| rooftop-stand | quest | 480x300 | 6 | 3.56 | 5 (3.31) | 0 | 76 (62) | 624830 (581628) | 3 / 3 | 0 | 0 | 0 | 863 | 1 | 43.9 | 70.8/76.3 | 197.8 | 168.24 | 9311.9 |

## Over budget

- cw-street [quest]: triangles 783809 > 750000 (known: street view: layers outside the drawn controller (characters, buildings, wharf detail))
- cw-street [quest]: upload_kb 851 > 512 (known: instance re-upload of culled street batches on each eye move)
- moglob-aerial [quest]: upload_kb 973 > 512 (known: instance re-upload of culled street batches; 762 KB fully streamed)
- rooftop-stand [quest]: upload_kb 863 > 512 (known: instance re-upload of culled street batches; 1014 KB)
