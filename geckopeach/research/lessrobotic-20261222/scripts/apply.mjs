// Set changed values in a voice of a checkout: in its `plan` where that holds the knob, else in its `values` (where the bake tools put them).
export function apply(V, set) {
  const undo = []
  const put = (o, k, x) => {
    const had = k in o
    const v = o[k]
    undo.push(() => (had ? (o[k] = v) : delete o[k]))
    o[k] = x
  }
  put(V, 'values', { ...V.values })
  for (const [k, x] of Object.entries(set)) {
    const [t, f] = k.split('.')
    if (t === 'VOICE') put(V, f, x)
    else if (V.plan?.[t] && f in V.plan[t]) put(V.plan[t], f, x)
    else V.values[k] = x
  }
  return () => { while (undo.length) undo.pop()() }
}
export function valueOf(V, tables, k) {
  const [t, f, g] = k.split('.')
  if (t === 'VOICE') return V[f]
  if (V.values && k in V.values) return V.values[k]
  if (V.plan?.[t] && f in V.plan[t]) return V.plan[t][f]
  return g ? tables[t][f][g] : tables[t][f]
}
