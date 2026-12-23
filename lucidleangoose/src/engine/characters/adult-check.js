// May a human body be shown without clothes? Only an adult: age 25 or more AND measured adult proportions of the RESULT. Rules: skills/person-bodies/SKILL.md.
// The measures come from scripts/sdf-body/measures.mjs, which measures the finished skin; numbers that a parent or a parameter names do not count.

/** Women of 22 to 33 years, 132 persons, mm: value at 1763 mm of height, one standard deviation (docs/people-body/adult-measurements.md). Another height is scaled in proportion. */
export const WOMEN = Object.freeze({
  'shoulder width, bone to bone': [382, 15], 'pelvis width': [291, 22], 'hip width': [326, 18], 'chest width': [269, 17], 'chest girth': [883, 55], 'waist girth': [718, 67], 'hip girth': [990, 60], 'thigh girth': [587, 46], 'knee girth': [367, 21], 'calf girth': [361, 24], 'upper arm girth': [284, 24], 'wrist girth': [155, 8],
})
export const LEAST_AGE = 25
/** Designed limits, no survey opened yet: an adult is about 7 to 8 heads high, a child fewer. */
export const HEADS = Object.freeze([7, 8.3])
/** Height at which the table is read, and the range in which it is used. */
const TALL = 1763, HEIGHTS = [1500, 1950]

/** { ok, why }: why names each reason against it. body: { species, form ('F' or 'M'), age, measures: { name: mm }, mark }, mark: the mark of the numbers that made the skin now. Anything that is missing is a reason. */
export function mayBeUnclothed(body, mark) {
  const why = [], m = body?.measures ?? {}, num = (n) => Number.isFinite(m[n])
  if (body?.species !== 'human') return { ok: false, why: ['this check knows only humans'] }
  if (!(body.age >= LEAST_AGE)) why.push('age is not ' + LEAST_AGE + ' or more')
  if (body.form !== 'F') why.push('no table of measures for this form')
  if (mark === undefined || body.mark !== mark) why.push('the measures are not those of this skin')
  if (!num('stature') || m.stature < HEIGHTS[0] || m.stature > HEIGHTS[1]) why.push('stature is outside ' + HEIGHTS.join(' to ') + ' mm')
  const head = m['head height (chin to crown)'], heads = m.stature / head
  if (!(heads >= HEADS[0] && heads <= HEADS[1])) why.push('stature is not ' + HEADS.join(' to ') + ' heads')
  // Too small is a reason against it at 2 sd; too large only at 4 sd, because adults can be broad and heavy.
  for (const [n, [mean, sd]] of Object.entries(WOMEN)) { const z = num(n) ? (m[n] * (TALL / m.stature) - mean) / sd : NaN; if (!(z > -2 && z < 4)) why.push(n + ' is not that of an adult') }
  return { ok: !why.length, why }
}
