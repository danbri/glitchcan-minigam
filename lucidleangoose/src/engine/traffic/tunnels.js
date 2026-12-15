// Road tunnels for the traffic: the levels of a lane graph's links that run in a tunnel, from Moglob's
// below-ground data (public/moglob/under.json, scripts/build-moglob-under.mjs: OpenStreetMap tunnel ways at the
// level Moglob's below-ground rule gives them, ODbL 1.0). The road tiles the graph is built from carry no tunnel
// or layer tag, so a link is in a tunnel when its two ends and its middle lie on one road tunnel line of that data
// (within `near` metres, running along it, the same name or no name). Nothing is made up: a tunnel the data does
// not have stays at street level (see `unmatched`). Docs: docs/traffic-20261215.md, section 8.

/**
 * An index of the road tunnels in `data` (under.json: { tunnels: [{ k, name, pts: [[x, z, y], ...] }] }, model
 * metres, y above ODN). Returns { lines, level(link) -> [ya, yb] | null, unmatched(links) -> names }.
 */
export function tunnelIndex(data, { near = 5, cell = 60 } = {}) {
  const lines = (data?.tunnels ?? []).filter((t) => t.k === 'road' && t.pts?.length > 1).map((t) => ({ name: t.name ?? '', pts: t.pts }))
  // segments in a grid of `cell` metres: [line, i] for the segment pts[i - 1] -> pts[i]
  const grid = new Map()
  const key = (i, j) => i * 73856093 + j
  lines.forEach((t, n) => {
    for (let i = 1; i < t.pts.length; i++) {
      const a = t.pts[i - 1],
        b = t.pts[i]
      const i0 = Math.floor((Math.min(a[0], b[0]) - near) / cell),
        i1 = Math.floor((Math.max(a[0], b[0]) + near) / cell)
      const j0 = Math.floor((Math.min(a[1], b[1]) - near) / cell),
        j1 = Math.floor((Math.max(a[1], b[1]) + near) / cell)
      for (let x = i0; x <= i1; x++)
        for (let z = j0; z <= j1; z++) {
          const k = key(x, z)
          if (!grid.has(k)) grid.set(k, [])
          grid.get(k).push(n, i)
        }
    }
  })
  /** The nearest point on line n's segments in the cell of (x, z): { d, y, dx, dz } or null. */
  function onLine(x, z, n = -1) {
    const list = grid.get(key(Math.floor(x / cell), Math.floor(z / cell)))
    if (!list) return null
    let best = null
    for (let k = 0; k < list.length; k += 2) {
      const ln = list[k]
      if (n >= 0 && ln !== n) continue
      const p = lines[ln].pts
      const a = p[list[k + 1] - 1],
        b = p[list[k + 1]]
      const dx = b[0] - a[0],
        dz = b[1] - a[1]
      const l2 = dx * dx + dz * dz || 1
      const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2))
      const d = Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz)
      if (d <= near && (!best || d < best.d)) {
        const l = Math.sqrt(l2)
        best = { d, line: ln, y: a[2] + u * (b[2] - a[2]), dx: dx / l, dz: dz / l }
      }
    }
    return best
  }
  /** [ya, yb] (metres above ODN) at a link's two ends when it runs in a tunnel, else null. */
  function level(L) {
    const m = onLine((L.ax + L.bx) / 2, (L.az + L.bz) / 2)
    if (!m) return null
    const t = lines[m.line]
    if (t.name && L.name && t.name !== L.name) return null
    // along the line, not across it
    if (Math.abs(m.dx * L.dx + m.dz * L.dz) < 0.85) return null
    const a = onLine(L.ax, L.az, m.line),
      b = onLine(L.bx, L.bz, m.line)
    if (!a || !b) return null
    return [a.y, b.y]
  }
  /** Names of links that look like tunnels by name and that no line of the data covers (for the record). */
  function unmatched(links) {
    const out = new Map()
    for (const L of links) {
      if (!L || !/tunnel/i.test(L.name ?? '') || /approach|avenue|road$/i.test(L.name)) continue
      if (!level(L)) out.set(L.name, (out.get(L.name) ?? 0) + L.len)
    }
    return [...out].map(([name, m]) => ({ name, metres: Math.round(m) }))
  }
  return { lines, level, unmatched }
}
