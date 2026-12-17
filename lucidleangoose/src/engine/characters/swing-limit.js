// Bound one command in a damped least-squares swing. The joint can still
// travel past a soft stop. Only the muscle set points change.
export function createSwingLimit({ joint, redistribute = 1, margin = 0 }, joints) {
  const j = joints[joint]
  if (!Number.isInteger(joint) || !j || !Number.isFinite(j.lo) || !Number.isFinite(j.hi) ||
    !Number.isFinite(margin) || margin < 0 || 2 * margin >= j.hi - j.lo ||
    !Number.isFinite(redistribute) || redistribute < 0 || redistribute > 1)
    throw new RangeError('Invalid swing joint, margin or redistribution')
  return { joint, redistribute, lo: j.lo + margin, hi: j.hi - margin, request: NaN }
}

// inv = (J Jᵀ + λ² I)⁻¹ from the unconstrained step. Removing column c
// also removes its imposed correction from the residual. The rank-one
// update to the dual solution is inv c (old - bound) / (1 - cᵀ inv c).
// Interpolate between clipping alone and the reduced solution.
export function limitSwing(limit, joints, columns, inv) {
  const k = limit.joint, joint = joints[k]
  const old = limit.request = joint.stance
  const bound = Math.max(limit.lo, Math.min(limit.hi, old))
  if (bound === old) return
  joint.stance = bound
  if (!limit.redistribute) return
  const c = columns[k]
  const x = inv[0]*c[0] + inv[1]*c[1] + inv[2]*c[2]
  const y = inv[3]*c[0] + inv[4]*c[1] + inv[5]*c[2]
  const z = inv[6]*c[0] + inv[7]*c[1] + inv[8]*c[2]
  const d = 1 - (c[0]*x + c[1]*y + c[2]*z)
  if (!(d > 1e-8 && Number.isFinite(d))) return
  const scale = limit.redistribute * (old - bound) / d
  for (let i = 0; i < joints.length; i++) {
    if (i === k) continue
    const a = columns[i]
    joints[i].stance += scale * (a[0]*x + a[1]*y + a[2]*z)
  }
}
