const m = await import(process.cwd() + '/geckopeach/tools/render.mjs')
const t = 'The birch canoe slid on the smooth planks. Glue the sheet to the dark blue background.'
let best = 1e9
for (let r = 0; r < 3; r++) { const t0 = performance.now(); const a = m.renderText(t, 'man', 48000).audio; const dt = (performance.now() - t0) / 1000; best = Math.min(best, dt / (a.length / 48000)) }
console.log((100 * best).toFixed(1) + '% of a core')
