// Head link, at rest. Millimetres. Both the SDF cuts and the nasal waveguide
// read these estimates. A seed for fitting, not measurements of the performer.
export const maxillary = {
  type: 'mirror', axis: 'z',
  child: {
    type: 'mass', id: 'maxillary-sinus', link: 'head',
    params: { at: [56, 84, 29], radii: [17, 16, 12], turn: [0, 0, 0], blend: 0 },
    anatomy: { tissue: 'air', port: 'middle meatus', radius: 1.5, length: 6, quality: 3 },
  },
}

// Parallel, equal left and right cavities. Keep the port correction per side.
export function nasalLoad(node = maxillary) {
  const { params: { radii: [x, y, z] }, anatomy: { radius, length, quality } } = node.child
  if (![x, y, z, length, quality].every(v => Number.isFinite(v) && v > 0) || !Number.isFinite(radius) || radius < 0) throw RangeError('Invalid sinus geometry')
  if (radius === 0) return null
  const count = node.type === 'mirror' ? 2 : 1
  return { area: count * Math.PI * radius ** 2 * 1e-6, volume: count * (4 * Math.PI / 3) * x * y * z * 1e-9,
    length: (length + 1.7 * radius) * 1e-3, quality }
}
