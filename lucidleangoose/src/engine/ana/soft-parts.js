// Where the swing of the soft body ends on Ana: the volume has no head and no hands, and shoes hold the feet. Heights in m at rest. No imports, for the checks in Node.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** 0 trunk, 1 and 2 arms, 3 and 4 legs (skinOf in ../characters/soft-bind.js); z above 0 is the right side. */
export const partOf = (y, z, arm) => (arm > 0.5 ? 1 : y < 0.8 ? 3 : 0) + (arm > 0.5 || y < 0.8 ? +(z < 0) : 0)
/** How much of the swing a point takes: nothing at the join with the head, at the wrists and at the feet. */
export const fadeOf = (x, y, part) => (part === 1 || part === 2 ? smooth(0.89, 0.97, y) : smooth(0.1, 0.24, y)) * (1 - smooth(1.37, 1.45, y))
/** Trousers of firm cloth hold what is under them: this part of the swing goes (a choice, no measurement). */
export const supportOf = (y, part) => (part === 1 || part === 2 ? 0 : 0.5 * (1 - smooth(0.98, 1.06, y)))
