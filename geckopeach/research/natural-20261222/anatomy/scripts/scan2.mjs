import { run } from './scan.mjs'
for (const Z of [1.5, 2.5, 4]) for (const press of [0, 0.02, 0.05]) for (const [k2, kc, z2] of [[3500, 2000, 0.2], [2500, 4000, 0.25], [1500, 5000, 0.3]]) {
  const o = { m1: 0.01 * Z, m2: 0.01 * Z, M: 0.05 * Z, k1: 5000 * Z, k2: k2 * Z, kc: kc * Z, K: 1e5 * Z, z2, press }
  console.log(Z, press, k2, kc, z2, [3, 5, 8, 12].map((p) => { const r = run(o, p, 0.015); return `${r.f.toFixed(0)}/${r.pk.toFixed(0)}/${(r.m / 1e5).toFixed(1)}/${r.oq.toFixed(2)}` }).join('  '), '| s1.5', (() => { const r = run(o, 8, 0.015, 1.5); return `${r.f.toFixed(0)}/${r.pk.toFixed(0)}/${r.oq.toFixed(2)}` })()) }
