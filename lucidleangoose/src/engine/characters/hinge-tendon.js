// One tendon over a smooth, coaxial cylinder. All coordinates are in
// the proximal frame, relative to the hinge at zero joint angle. +X is
// lateral. anatomy.js turns the distal link about -X as angle increases.
// Metres and radians. The selected side stays fixed past 180 degrees.
// solve() reuses its result. point() writes a caller-owned XYZ triple.
export function createHingeTendon({ origin, insertion, radius, sign }) {
  const [x, y, z] = origin,
    [u, v, w] = insertion
  if (
    ![x, y, z, u, v, w, radius].every(Number.isFinite) ||
    Math.abs(sign) !== 1 ||
    typeof sign !== 'number'
  )
    throw new RangeError('Expected finite anchors, radius and a sign of +1 or -1')
  const a = Math.hypot(y, z),
    b = Math.hypot(v, w),
    dx = u - x,
    r = radius
  if (!(r > 0 && r < Math.min(a, b))) throw new RangeError('Both anchors must be outside the cylinder')
  const tau = 2 * Math.PI
  const start = Math.atan2(z, y)
  const zero = (sign * (Math.atan2(w, v) - start) + tau) % tau
  const alpha = Math.acos(r / a),
    beta = Math.acos(r / b)
  const contact = start + sign * alpha
  const ta = Math.sqrt(a * a - r * r),
    tb = Math.sqrt(b * b - r * r)
  const ay = r * Math.cos(contact),
    az = r * Math.sin(contact)
  const result = { length: 0, arm: 0, directLength: 0, directArm: 0, arc: 0, enter: 0, exit: 0 }
  let by, bz, iy, iz, span
  function solve(angle) {
    // Unwrap from the authored rest geometry. Choosing the smaller
    // angle at each step would switch sides on a deep bend.
    const sweep = zero - sign * angle
    if (!(sweep >= 0 && sweep < tau)) throw new RangeError('Angle crosses the anchor seam')
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const nextY = c * v + s * w,
      nextZ = c * w - s * v
    const dy = nextY - y,
      dz = nextZ - z
    const straight = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (!(straight > 0)) throw new RangeError('Coincident anchors')
    iy = nextY
    iz = nextZ
    result.directLength = straight
    result.directArm = (y * iz - z * iy) / straight
    const arc = sweep - alpha - beta
    if (arc <= 0) {
      result.arc = result.enter = result.exit = 0
      result.length = straight
      result.arm = result.directArm
    } else {
      // Unroll the cylinder. Tangents and arc form one line with a
      // constant lateral slope, including the two straight spans.
      span = ta + r * arc + tb
      result.arc = arc
      result.enter = ta / span
      result.exit = 1 - tb / span
      result.length = Math.sqrt(span * span + dx * dx)
      result.arm = (sign * r * span) / result.length
      const departure = contact + sign * arc
      by = r * Math.cos(departure)
      bz = r * Math.sin(departure)
    }
    return result
  }
  function point(t, out) {
    if (!(result.length > 0 && t >= 0 && t <= 1))
      throw new RangeError('Solve first, then sample from 0 to 1')
    out[0] = x + t * dx
    if (!result.arc) {
      out[1] = y + t * (iy - y)
      out[2] = z + t * (iz - z)
    } else if (t <= result.enter) {
      const f = t / result.enter
      out[1] = y + f * (ay - y)
      out[2] = z + f * (az - z)
    } else if (t >= result.exit) {
      const f = (1 - t) / (1 - result.exit)
      out[1] = iy + f * (by - iy)
      out[2] = iz + f * (bz - iz)
    } else {
      const theta = contact + (sign * (t * span - ta)) / r
      out[1] = r * Math.cos(theta)
      out[2] = r * Math.sin(theta)
    }
    return out
  }
  // A stance reflex may request a virtual equilibrium outside the single
  // winding. Its attainable length saturates at the nearest end of the
  // winding. Keep solve() strict for measured angles and leave point()
  // on the actual path when evaluating the command.
  function targetLength(angle) {
    if (!Number.isFinite(angle)) throw new RangeError('Expected a finite tendon target')
    const sweep = Math.max(0, Math.min(tau, zero - sign * angle))
    const arc = sweep - alpha - beta
    if (arc <= 0)
      return Math.sqrt(dx * dx + (a - b) ** 2 + 2 * a * b * (1 - Math.cos(sweep)))
    return Math.sqrt((ta + r * arc + tb) ** 2 + dx * dx)
  }
  return { solve, point, targetLength, minAngle: sign > 0 ? zero - tau : -zero,
    maxAngle: sign > 0 ? zero : tau - zero }
}

// Same offsets and splay as segmentPoint in anatomy.js. A root joint
// or a muscle across several joints needs a different attachment model.
export function hingeAnchors(limb, muscle) {
  const { origin: a, insertion: b, sign } = muscle
  if (
    !a ||
    !b ||
    a.frame !== limb.name ||
    b.frame !== limb.name ||
    a.seg + 1 !== b.seg ||
    muscle.joint !== limb.name + b.seg ||
    !limb.segments[a.seg] ||
    !limb.segments[b.seg]
  )
    throw new Error('Expected one muscle across adjacent segments of the same limb')
  function relative(p, t) {
    const link = limb.segments[p.seg],
      d = link.length * t
    const [x, y, z] = p.off ?? [0, 0, 0]
    return [x * limb.side + (link.splay ?? 0) * d, y - d, z]
  }
  return { origin: relative(a, a.t - 1), insertion: relative(b, b.t), sign }
}

// One straight line across two consecutive, parallel hinges. Work in the
// middle segment's frame with its proximal pivot at the origin. An offset
// on the proximal link turns by +q, one on the distal link by -h.
// solve(h,q) reports both derivatives at the same instant, in metres per
// radian. Only use where the span can clear the intermediate bone.
export function twoHingeTendon(limb, muscle) {
  const {origin:a, insertion:b} = muscle
  const k=b.seg-1
  if (a.frame!==limb.name || b.frame!==limb.name || a.seg!==k-1 ||
      a.t!==1 || b.t!==0 || muscle.joint!==limb.name+b.seg || !limb.segments[k])
    throw Error('A two-hinge span needs anchors at the ends of the middle segment')
  const {length,splay=0}=limb.segments[k]
  const [x,y,z]=a.off, [u,v,w]=b.off
  const dx=(u-x)*limb.side+splay*length
  if (![x,y,z,u,v,w,dx,length].every(Number.isFinite) || length<=Math.hypot(y,z)+Math.hypot(v,w))
    throw RangeError('Overlapping two-hinge anchor ranges')
  const measured={}, target={}
  function solve(h,q,out=measured) {
    const c=Math.cos(q),s=Math.sin(q),ch=Math.cos(h),sh=Math.sin(h)
    const ay=c*y-s*z,az=s*y+c*z, by=ch*v+sh*w,bz=-sh*v+ch*w
    const dy=by-length-ay, dz=bz-az
    const L=Math.sqrt(dx*dx+dy*dy+dz*dz)
    // Each arm is minus the partial derivative of the same path length.
    out.length=L
    out.arm=(dz*by-dy*bz)/L
    out.proximalArm=(dz*ay-dy*az)/L
    return out
  }
  return {solve, targetLength:(h,q)=>solve(h,q,target).length}
}
