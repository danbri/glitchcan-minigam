// One resident-vertex budget shared by several streamed layers, as a view on
// the memory governor (governor.js): named pools of kind 'geometry' whose
// vertex counts share the governor's vertex cap. Kept for its callers; new
// code takes a governor. docs/governor-20261214.md.
import { createGovernor } from './governor.js'

export function vertexBudget(max, governor = createGovernor({ tier: 'desktop', mem: Infinity, vertices: max })) {
  const pools = new Map()
  const handle = (name) => {
    if (!pools.has(name)) pools.set(name, governor.pool(name, { kind: 'geometry' }))
    return pools.get(name)
  }
  return {
    governor,
    get max() {
      return governor.budgets.vertices
    },
    pool(name) {
      const p = handle(name)
      return { set: (n) => p.report({ vertices: n }), get: () => p.vertices }
    },
    total: () => governor.vertices(),
    report: () => Object.fromEntries(Object.entries(governor.stats().pools).map(([k, p]) => [k, p.vertices])),
  }
}
