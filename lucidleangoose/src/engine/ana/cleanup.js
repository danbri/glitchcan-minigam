// After the picnic. The trained Bin policy owns the approach and pickup.
// Carry and release are feedback skills. Only the scorer sees object truth.
const BASKET = { x: .31, z: .50, width: .38, span: .33, rim: .40 }
const clamp = v => Math.max(0, Math.min(1, v))
const box = (dims, p, colour, alpha = 1) => ({ alpha, kind: 'box', dims, at: [...p, 1,0,0, 0,1,0, 0,0,1], colour })

// A clear-sided compost crate with a wooden frame. The panels and floor
// match the five collision planes, so the landing stays visible.
function crate({ x, z, width, span, rim }) {
  const wood = [.28,.109,.039,.76], end = [.14,.046,.014,.81], panel = [.61,.36,.12,.45]
  const pieces = [box([width,.016,span], [x,.025,z], end)]
  for (const side of [-1, 1]) {
    const a = x + side*width/2, b = z + side*span/2
    pieces.push(box([.016,rim,span], [a,rim/2,z], panel, .15),
                box([width,rim,.016], [x,rim/2,b], panel, .15))
    for (const [y,h] of [[.017,.034], [rim-.034,.068]]) {
      pieces.push(box([.022,h,span], [a,y,z], wood), box([width,h,.022], [x,y,b], wood))
    }
    for (const corner of [-1,1]) pieces.push(box([.028,rim,.028], [a,rim/2,z+corner*span/2], end))
  }
  return pieces
}

export function cleanup(w, rim) {
  const { x, z, width, span, rim: lip } = BASKET
  w.bin_basket(x, z, width, span, lip)
  const basket = crate(BASKET)
  let tick = 0, carry = 0, release = 0, dipped = false, lost = 0
  let gust = 0, air = 0, wind = 0, automatic = true, blew = false
  let settled = 0, previous, held = false, fall = false, outcome = ''
  const palm = () => Array.from({ length: 8 }, (_, i) => w.bin_palm(i))

  function advance() {
    // A gust is weather, not an input to the policy. Force over time
    // integrates to the requested impulse in N s. Leaves show its direction.
    if (automatic && !blew && tick === 60) { gust = -7; air = 0; blew = true }
    wind = gust * Math.sin(Math.PI * air / 24)
    if (gust) {
      w.bin_push(0, wind / 15.3)
      if (++air === 24) { air = 0; gust = 0 }
    }
    const [a,b,c,u,,v,finger,thumb] = palm()
    const contact = Math.min(finger,thumb) > .5
    if (b < rim) dipped = true
    if (dipped && !carry && contact && b > rim + .105) carry = tick
    if (carry && !release) {
      lost = contact ? 0 : lost + 1
      // Project the hand centre over finger opening and the start of the
      // fall. Wait while moving too fast or before clearing the rim.
      const distance = Math.hypot(a + .22*u - x, c + .22*v - z)
      if (lost > 4 || (b > lip && distance < .105 && Math.hypot(u,v) < .48)) release = tick
    }
    if (!carry) w.bin_step()
    else {
      const elapsed = release ? tick-release : 0
      w.bin_carry(x, z, clamp((tick-carry)/14) * clamp(1-elapsed/14),
                  clamp(elapsed/5), clamp((elapsed-8)/18))
    }
    tick++
  }

  function judge(s) {
    const [a,b,c] = s.subarray(290,293)
    const speed = previous ? 30*Math.hypot(a-previous[0],b-previous[1],c-previous[2]) : Infinity
    previous = [a,b,c]
    held = !!s[3]
    fall = !!s[2]
    const inside = Math.abs(a-x) < width/2 && Math.abs(c-z) < span/2 && b > .025 && b < lip
    settled = !held && inside && speed < .12 ? settled+1 : 0
    outcome = ''
    if (fall) outcome = 'Lost balance'
    else if (settled >= 12) outcome = 'Core in the compost crate'
    else if (!inside && !held && b < .055) outcome = 'Missed the crate'
    else if (release && tick-release > 55 && !inside) outcome = 'The core slipped away'
    else if (!carry && tick >= 360) outcome = 'No pickup this time'
  }

  return {
    advance, judge,
    get motion() { return { tick, carry, release, wind, held, settled, outcome } },
    get status() {
      if (outcome) return outcome
      if (settled) return 'Waiting for the core to settle'
      if (release) return 'Letting go'
      if (gust) return carry ? 'Steadying the load' : 'Balancing in the wind'
      if (carry) return 'Over to the compost crate'
      if (held) return 'Lifting the core'
      return dipped ? 'Feeling between the scraps' : 'Looking for the apple core'
    },
    blast() { gust = 8; air = 0; blew = true },
    set automatic(v) { automatic = v },
    get things() {
      if (!gust) return basket
      return basket.concat(Array.from({ length: 16 }, (_,i) => {
        const p = air/24, angle = i*2.4 + p*8, cs = Math.cos(angle), sn = Math.sin(angle)
        return { kind: 'leaf', dims: [.037], colour: i%3 ? [.47,.54,.049,.65] : [.85,.37,.046,.65],
          at: [.05+.8*Math.sin(5*i), .23+1.38*((i*.618)%1)+.12*sn, Math.sign(gust)*(4*p-2-i*.036),
               cs,0,sn, sn*sn,cs,-cs*sn, -cs*sn,sn,cs*cs] }
      }))
    },
  }
}
