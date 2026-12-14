// Plain-data constructors. None of this authoring code runs in the viewer.
export const v = (name) => ({ var: name })
export const op = (expr, ...args) => ({ expr, args })
export const scalar = (value, min, max, description) => ({
  type: 'scalar',
  value,
  min,
  max,
  ...(description ? { description } : {}),
})
export const color = (value, description) => ({
  type: 'color3',
  value,
  ...(description ? { description } : {}),
})
export const ref = (id, params = {}) => ({
  type: 'ref',
  id,
  ...(Object.keys(params).length ? { params } : {}),
})
export const union = (...children) => ({ type: 'union', children })
export const smooth = (k, ...children) => ({ type: 'smoothUnion', k, children })
export const cut = (k, ...children) => ({ type: 'smoothSubtract', k, children })
export const mirror = (child, axis = 'x') => ({ type: 'mirror', axis, child })
function tr(translate, rotate, scale) {
  const result = {}
  if (translate != null && (!Array.isArray(translate) || translate.some((t) => t !== 0)))
    result.translate = translate
  if (rotate != null && (!Array.isArray(rotate) || rotate.some((t) => t !== 0))) result.rotate = rotate
  if (scale != null && scale !== 1) result.scale = scale
  return Object.keys(result).length ? { transform: result } : {}
}
export const xf = (child, translate, rotate, scale) => ({
  type: 'transform',
  ...tr(translate, rotate, scale),
  child,
})
export const mat = (finish, color, emit = 0) => ({ finish, color, ...(emit !== 0 ? { emit } : {}) })
function shape(type, params, paint, center, rotate) {
  const material = paint?.finish ? paint : { color: paint ?? [0.18, 0.22, 0.27] }
  return { type, params, material, ...tr(center, rotate) }
}
export const egg = (center, radii, paint, rotate) => shape('ellipsoid', { radii }, paint, center, rotate)
export const ball = (center, r, paint) => shape('sphere', { r }, paint, center)
export const bone = (start, end, r1, r2, paint) => shape('taper', { start, end, r1, r2 }, paint)
export const sweep = (start, control, end, radii, paint) =>
  shape('sweep', { start, control, end, radii }, paint)
export const web = (a, b, c, thickness, paint) => shape('membrane', { a, b, c, thickness }, paint)

// Slide a quadratic over the control polygon. A midpoint shared by
// neighbouring spans also has the same tangent and radius derivative.
export function brush(paints, ...stations) {
  const middle = (a, b) =>
    a.map((n, i) =>
      typeof n === 'number' && typeof b[i] === 'number'
        ? +((n + b[i]) / 2).toFixed(6)
        : op('mul', 0.5, op('add', n, b[i])),
    )
  return union(
    ...stations.slice(1, -1).map((b, i) => {
      const a = i === 0 ? stations[0] : middle(stations[i], b)
      const c = i === stations.length - 3 ? stations[i + 2] : middle(b, stations[i + 2])
      const paint = paints[Math.min(paints.length - 1, i)]
      const next = paints[Math.min(paints.length - 1, i + 1)]
      return sweep(a.slice(0, 3), b.slice(0, 3), c.slice(0, 3), [a[3], b[3], c[3]], {
        ...paint,
        endColor: next.color,
      })
    }),
  )
}
