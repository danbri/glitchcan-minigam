# Compare before-1 (ad66995c) with chunks-1 (chunked batching)

Made by `node scripts/bench.mjs --compare bench/2026-12-14-before-1.json bench/2026-12-14-chunks-1.json --threshold 0.3`. Software renderer: the counts are exact, the times are noisy (docs/bench-20261214.md, section 5). Notes: docs/draw-calls-20261214.md, section 8.

| Scenario | Metric | Before | After | Change | Flag |
| --- | --- | --- | --- | --- | --- |
| moglob-street | frame_ms median | 3992.0 | 2495.2 | -37.5% | better |
| moglob-street | frame_ms p95 | 5136.0 | 2693.0 | -47.6% | better |
| moglob-street | work_ms p95 | 74.9 | 24.0 | -68.0% | better |
| moglob-street | gpu_submit_ms median | 3899.1 | 2478.5 | -36.4% | better |
| moglob-street | gpu_submit_ms p95 | 5039.3 | 2614.9 | -48.1% | better |
| moglob-street | draws median | 86 | 98 | +14.0% |  |
| moglob-street | vertices median | 4,939,068 | 4,494,517 | -9.0% |  |
| moglob-aerial | frame_ms median | 4818.8 | 1386.4 | -71.2% | better |
| moglob-aerial | frame_ms p95 | 6114.3 | 2026.2 | -66.9% | better |
| moglob-aerial | work_ms p95 | 140.5 | 46.8 | -66.7% | better |
| moglob-aerial | gpu_submit_ms median | 4816.5 | 1419.9 | -70.5% | better |
| moglob-aerial | gpu_submit_ms p95 | 5934.8 | 1976.9 | -66.7% | better |
| moglob-aerial | draws median | 80 | 106 | +32.5% | REGRESSION |
| moglob-aerial | vertices median | 4,878,356 | 4,005,892 | -17.9% |  |
| moglob-street-quest | frame_ms median | 5818.1 | 2204.4 | -62.1% | better |
| moglob-street-quest | frame_ms p95 | 5818.1 | 2352.3 | -59.6% | better |
| moglob-street-quest | work_ms p95 | 196.6 | 22.8 | -88.4% | better |
| moglob-street-quest | gpu_submit_ms median | 5597.3 | 2164.6 | -61.3% | better |
| moglob-street-quest | gpu_submit_ms p95 | 5693.1 | 2324.6 | -59.2% | better |
| moglob-street-quest | draws median | 82 | 98 | +19.5% |  |
| moglob-street-quest | vertices median | 3,203,790 | 2,982,665 | -6.9% |  |
| moglob-aerial-quest | frame_ms median | 2656.7 | 1651.2 | -37.9% | better |
| moglob-aerial-quest | frame_ms p95 | 4457.3 | 2977.1 | -33.2% | better |
| moglob-aerial-quest | work_ms p95 | 107.4 | 48.7 | -54.7% | better |
| moglob-aerial-quest | gpu_submit_ms median | 2535.8 | 1604.2 | -36.7% | better |
| moglob-aerial-quest | gpu_submit_ms p95 | 4411.4 | 2929.9 | -33.6% | better |
| moglob-aerial-quest | draws median | 82 | 109 | +32.9% | REGRESSION |
| moglob-aerial-quest | vertices median | 3,377,250 | 2,952,681 | -12.6% |  |
