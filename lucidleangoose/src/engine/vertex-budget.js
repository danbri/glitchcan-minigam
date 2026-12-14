// One resident-vertex budget shared by several streamed layers (terrain
// patches, Moglob cell tiles, ...): each layer reports its own count to a
// named pool and checks the total before it loads more. A first step to
// Moglob's governor (londat docklands/governor.js: one memory budget per
// device class, LRU across pools); here each pool evicts its own idle items.
// Plan: docs/convergence-plan-20261214.md, step 4; use: docs/terrain-20261214.md.

export function vertexBudget(max) {
  const pools = new Map()
  const budget = {
    max,
    pool(name) {
      if (!pools.has(name)) pools.set(name, { n: 0 })
      const p = pools.get(name)
      return { set: (n) => (p.n = n), get: () => p.n }
    },
    total() {
      let t = 0
      for (const p of pools.values()) t += p.n
      return t
    },
    report: () => Object.fromEntries([...pools].map(([k, p]) => [k, p.n])),
  }
  return budget
}
