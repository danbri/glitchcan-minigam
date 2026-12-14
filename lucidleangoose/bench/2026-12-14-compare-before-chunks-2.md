# Compare before-2 (ad66995c) with chunks-2 (chunked batching)

Made by `node scripts/bench.mjs --compare bench/2026-12-14-before-2.json bench/2026-12-14-chunks-2.json --threshold 0.3`. Software renderer: the counts are exact, the times are noisy (docs/bench-20261214.md, section 5). Notes: docs/draw-calls-20261214.md, section 8.

| Scenario | Metric | Before | After | Change | Flag |
| --- | --- | --- | --- | --- | --- |
| moglob-street | frame_ms median | 4714.6 | 2401.4 | -49.1% | better |
| moglob-street | frame_ms p95 | 5126.6 | 2730.9 | -46.7% | better |
| moglob-street | work_ms p95 | 91.7 | 28.9 | -68.5% | better |
| moglob-street | gpu_submit_ms median | 4672.9 | 2372.9 | -49.2% | better |
| moglob-street | gpu_submit_ms p95 | 5095.0 | 2697.1 | -47.1% | better |
| moglob-street | draws median | 88 | 98 | +11.4% |  |
| moglob-street | vertices median | 4,958,724 | 4,501,537 | -9.2% |  |
| moglob-aerial | frame_ms median | 2345.0 | 1598.9 | -31.8% | better |
| moglob-aerial | frame_ms p95 | 3118.2 | 2325.7 | -25.4% |  |
| moglob-aerial | work_ms p95 | 46.3 | 69.7 | +50.5% | REGRESSION |
| moglob-aerial | gpu_submit_ms median | 2298.1 | 1448.1 | -37.0% | better |
| moglob-aerial | gpu_submit_ms p95 | 3089.5 | 2243.3 | -27.4% |  |
| moglob-aerial | draws median | 82 | 108 | +31.7% | REGRESSION |
| moglob-aerial | vertices median | 4,951,442 | 4,253,088 | -14.1% |  |
| moglob-street-quest | frame_ms median | 3637.3 | 2202.2 | -39.5% | better |
| moglob-street-quest | frame_ms p95 | 3993.8 | 2989.2 | -25.1% |  |
| moglob-street-quest | work_ms p95 | 50.7 | 36.6 | -27.8% |  |
| moglob-street-quest | gpu_submit_ms median | 3415.7 | 2160.0 | -36.8% | better |
| moglob-street-quest | gpu_submit_ms p95 | 3979.5 | 3331.0 | -16.3% |  |
| moglob-street-quest | draws median | 88 | 94 | +6.8% |  |
| moglob-street-quest | vertices median | 3,404,898 | 2,969,744 | -12.8% |  |
| moglob-aerial-quest | frame_ms median | 1752.6 | 2058.9 | +17.5% |  |
| moglob-aerial-quest | frame_ms p95 | 2468.5 | 2812.3 | +13.9% |  |
| moglob-aerial-quest | work_ms p95 | 44.0 | 71.2 | +61.8% | REGRESSION |
| moglob-aerial-quest | gpu_submit_ms median | 1728.8 | 2007.1 | +16.1% |  |
| moglob-aerial-quest | gpu_submit_ms p95 | 2435.0 | 2769.8 | +13.8% |  |
| moglob-aerial-quest | draws median | 82 | 115 | +40.2% | REGRESSION |
| moglob-aerial-quest | vertices median | 3,426,058 | 3,023,115 | -11.8% |  |
