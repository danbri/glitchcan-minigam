// Height field in metres for Heath's contact solver and ground mesh.
const track = {amplitude: 0.025, xFrequency: 0.92, zFrequency: 0.09}
const sides = {amplitude: 0.115, xFrequency: 1.65, zFrequency: 1.35, edge: 0.35, blendWidth: 0.90}

// Eight unit gradients, rotated by pi/8 so all have a longitudinal component.
const longGradient = 0.9238795325
const shortGradient = 0.3826834324

function corner(x, z, dx, dz) {
  let hash = Math.imul(x, 0x9e3779b1) ^ Math.imul(z, 0x85ebca77)
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d)
  hash ^= hash >>> 15
  const swap = hash & 1
  const gx = (swap ? shortGradient : longGradient) * (hash & 2 ? -1 : 1)
  const gz = (swap ? longGradient : shortGradient) * (hash & 4 ? -1 : 1)
  return [gx * dx + gz * dz, gx, gz]
}

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10)
}

function fadeDerivative(t) {
  return 30 * t * t * (t - 1) * (t - 1)
}

function blend(a, b, weight, weightDx, weightDz) {
  const heightChange = b[0] - a[0]
  return [
    a[0] + weight * heightChange,
    a[1] + weight * (b[1] - a[1]) + weightDx * heightChange,
    a[2] + weight * (b[2] - a[2]) + weightDz * heightChange,
  ]
}

function perlin(x, z) {
  const cellX = Math.floor(x)
  const cellZ = Math.floor(z)
  const dx = x - cellX
  const dz = z - cellZ
  const u = fade(dx)
  const du = fadeDerivative(dx)
  const near = blend(corner(cellX, cellZ, dx, dz), corner(cellX + 1, cellZ, dx - 1, dz), u, du, 0)
  const far = blend(corner(cellX, cellZ + 1, dx, dz - 1), corner(cellX + 1, cellZ + 1, dx - 1, dz - 1), u, du, 0)
  return blend(near, far, fade(dz), 0, fadeDerivative(dz))
}

// Return height, longitudinal slope and transverse slope.
export function groundAt([x, z]) {
  const [height, dx, dz] = perlin(x * track.xFrequency, z * track.zFrequency)
  const result = [track.amplitude * height, track.amplitude * track.xFrequency * dx, track.amplitude * track.zFrequency * dz]
  const distance = Math.abs(z) - sides.edge
  if (distance <= 0) return result

  const t = Math.min(distance / sides.blendWidth, 1)
  const relief = sides.amplitude * fade(t)
  const reliefDz = sides.amplitude * fadeDerivative(t) * Math.sign(z) / sides.blendWidth
  const [sideHeight, sideDx, sideDz] = perlin(x * sides.xFrequency, z * sides.zFrequency)
  return [
    result[0] + relief * sideHeight,
    result[1] + relief * sides.xFrequency * sideDx,
    result[2] + relief * sides.zFrequency * sideDz + reliefDz * sideHeight,
  ]
}

export const groundCode = /* wgsl */ `
fn heathGroundCorner(cell: vec2i, delta: vec2f) -> vec3f {
  var hash = (bitcast<u32>(cell.x) * 0x9e3779b1u) ^ (bitcast<u32>(cell.y) * 0x85ebca77u);
  hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
  hash ^= hash >> 15u;
  let swap = (hash & 1u) != 0u;
  let gx = select(${longGradient}, ${shortGradient}, swap) * select(1.0, -1.0, (hash & 2u) != 0u);
  let gz = select(${shortGradient}, ${longGradient}, swap) * select(1.0, -1.0, (hash & 4u) != 0u);
  return vec3f(dot(vec2f(gx, gz), delta), gx, gz);
}

fn heathGroundFade(t: f32) -> f32 {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

fn heathGroundFadeDerivative(t: f32) -> f32 {
  return 30.0 * t * t * (t - 1.0) * (t - 1.0);
}

fn heathGroundBlend(a: vec3f, b: vec3f, weight: f32, weightGradient: vec2f) -> vec3f {
  return a + weight * (b - a) + vec3f(0.0, weightGradient * (b.x - a.x));
}

fn heathGroundPerlin(p: vec2f) -> vec3f {
  let cell = vec2i(floor(p));
  let delta = p - vec2f(cell);
  let u = heathGroundFade(delta.x);
  let du = vec2f(heathGroundFadeDerivative(delta.x), 0.0);
  let near = heathGroundBlend(heathGroundCorner(cell, delta),
    heathGroundCorner(cell + vec2i(1, 0), delta - vec2f(1.0, 0.0)), u, du);
  let far = heathGroundBlend(heathGroundCorner(cell + vec2i(0, 1), delta - vec2f(0.0, 1.0)),
    heathGroundCorner(cell + vec2i(1, 1), delta - vec2f(1.0, 1.0)), u, du);
  return heathGroundBlend(near, far, heathGroundFade(delta.y), vec2f(0.0, heathGroundFadeDerivative(delta.y)));
}

fn groundAt(xz: vec2f) -> vec3f {
  let trackFrequency = vec2f(${track.xFrequency}, ${track.zFrequency});
  let trackNoise = heathGroundPerlin(xz * trackFrequency);
  let base = ${track.amplitude} * vec3f(trackNoise.x, trackNoise.yz * trackFrequency);
  let distance = abs(xz.y) - ${sides.edge};
  if (distance <= 0.0) { return base; }

  let t = min(distance / ${sides.blendWidth}, 1.0);
  let relief = ${sides.amplitude} * heathGroundFade(t);
  let reliefDz = ${sides.amplitude} * heathGroundFadeDerivative(t) * sign(xz.y) / ${sides.blendWidth};
  let sideFrequency = vec2f(${sides.xFrequency}, ${sides.zFrequency});
  let sideNoise = heathGroundPerlin(xz * sideFrequency);
  return base + relief * vec3f(sideNoise.x, sideNoise.yz * sideFrequency) + vec3f(0.0, 0.0, reliefDz * sideNoise.x);
}
`
