// set ACOUSTIC knobs from env GK (json) then run gpu-check
const tc = await import(process.env.REPO + '/geckopeach/src/tract-core.js')
for (const [k, v] of Object.entries(JSON.parse(process.env.GK || '{}'))) tc.ACOUSTIC[k] = v
await import(process.env.REPO + '/geckopeach/tools/gpu-check.mjs')
