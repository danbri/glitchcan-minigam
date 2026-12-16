// lev.mjs: median level (dB) of the loudest 30% of 20 ms frames, raw engine output, 6 Harvard sentences
const m = await import(process.cwd() + '/geckopeach/tools/render.mjs')
const texts = ['The birch canoe slid on the smooth planks.', 'Glue the sheet to the dark blue background.', 'It is easy to tell the depth of a well.', 'These days a chicken leg is a rare dish.', 'Rice is often served in round bowls.', 'The juice of lemons makes fine punch.']
for (const v of ['man', 'woman']) {
  const L = []
  for (const t of texts) { const a = m.renderText(t, v, 48000).audio; for (let k = 0; k + 960 < a.length; k += 960) { let s = 0; for (let i = k; i < k + 960; i++) s += a[i] * a[i]; L.push(10 * Math.log10(s / 960 + 1e-12)) } }
  L.sort((x, y) => y - x); console.log(v, L[Math.floor(L.length * 0.15)].toFixed(2))
}
