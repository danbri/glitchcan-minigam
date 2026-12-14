// Harbour geometry adapted from danbri/glitchcan-minigam, Drift City,
// wgsl-common and wgsl-scene in drift-city/dist/city.html.
// https://github.com/danbri/glitchcan-minigam/tree/HEAD/drift-city
//
// The host provides driftSeconds() and fills the original Cell record.
// Evaluate in metres from the centre of the 26 m lot, with pavement at y=0.
// The two results are a distance estimate and Drift's numeric material.
// Warps and repetitions mean these are not exact Euclidean distances.
// This subset excludes props, traffic, vegetation, steam and terrain.
export const DRIFT_FIELDS = /* wgsl */ `
struct Cell { typ: i32, roof: i32, fl: i32, treeTop: f32, h: f32, top: f32, w: vec2f, off: vec2f, v: f32, s: f32, seed: i32, egg: i32 };

fn hsh(x: i32, y: i32, k: i32) -> f32 {
  var h: u32 = bitcast<u32>(x) * 374761393u + bitcast<u32>(y) * 668265263u + bitcast<u32>(k) * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = h ^ (h >> 16u);
  return f32(h & 0xffffffu) / 16777216.0;
}

fn rot2(v: vec2f, a: f32) -> vec2f {
  let c = cos(a);
  let s = sin(a);
  return vec2f(c * v.x - s * v.y, s * v.x + c * v.y);
}

fn smin(a: f32, b: f32, k: f32) -> f32 {
  let h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

fn sdBox(p: vec3f, b: vec3f) -> f32 {
  let q = abs(p) - b;
  return length(max(q, vec3f(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);
}

fn sdRoundRect(p: vec2f, b: vec2f, r: f32) -> f32 {
  let q = abs(p) - b + r;
  return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn sdCrystal(p: vec3f, r: f32, h: f32) -> f32 {
  let q = abs(p.xz);
  let hr = max(q.x * 0.866025 + q.y * 0.5, q.y);
  let k = 1.9;
  let tip = ((p.y - h) + k * hr) / sqrt(1.0 + k * k);
  return max(max(hr - r, tip), -p.y - 1.0);
}

fn sdSeg(p: vec3f, a: vec3f, b: vec3f) -> f32 {
  let pa = p - a;
  let ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

fn sdEll(q: vec3f, r: vec3f) -> f32 { return (length(q / r) - 1.0) * min(min(r.x, r.y), r.z); }
fn sdCyl(q: vec3f, r: f32, y0: f32, y1: f32) -> f32 { return max(length(q.xz) - r, max(y0 - q.y, q.y - y1)); }
fn sdCone(q: vec3f, r0: f32, y0: f32, y1: f32) -> f32 {
  let t = clamp((q.y - y0) / (y1 - y0), 0.0, 1.0);
  return max((length(q.xz) - r0 * (1.0 - t)) * 0.8, max(y0 - q.y, q.y - y1));
}
fn rotY(q: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * q.x + s * q.z, q.y, -s * q.x + c * q.z); }

fn modern(p: vec3f, c: Cell) -> vec2f {
  let h = c.h;
  let w = c.w;
  var d = 0.0;
  var m = 1.0;
  if (c.v < 0.4) {
    let d1 = sdBox(p - vec3f(0.0, h * 0.3, 0.0), vec3f(w.x, h * 0.3, w.y));
    let d2 = sdBox(p - vec3f(0.0, h * 0.5, 0.0), vec3f(w.x * 0.74, h * 0.5, w.y * 0.74));
    let d3 = sdBox(p - vec3f(0.0, h * 0.53, 0.0), vec3f(w.x * 0.5, h * 0.53, w.y * 0.5));
    d = min(min(d1, d2), d3) - 0.2;
  } else if (c.v < 0.72) {
    let rr = min(w.x, w.y) * 0.85;
    d = max(sdRoundRect(p.xz, w, rr), abs(p.y - h * 0.5) - h * 0.5);
    let sy = p.y - 4.0 * round(p.y / 4.0);
    let slab = max(max(sdRoundRect(p.xz, w + 0.45, rr + 0.45), abs(sy) - 0.22), p.y - h);
    if (slab < d) { m = 10.0; }
    d = min(d, slab);
  } else {
    var ww = min(w, vec2f(6.2));
    ww *= min(1.0, (9.1 - length(c.off)) / length(ww));
    let a = p.y * 0.011 * select(-1.0, 1.0, c.s > 0.5);
    let qz = rot2(p.xz, a);
    d = (sdBox(vec3f(qz.x, p.y - h * 0.5, qz.y), vec3f(ww.x, h * 0.5, ww.y)) - 0.3) * 0.85;
  }
  if (h > 80.0) {
    let ant = max(length(p.xz) - 0.35, abs(p.y - (h + 7.0)) - 8.0);
    if (ant < d) { m = 10.0; }
    d = min(d, ant);
  }
  return vec2f(d, m);
}

// The harbour arm mostly emits modern blocks and port infrastructure.
// Keep three historic silhouettes for the approach from the civic centre.
fn historic(p: vec3f, c: Cell) -> vec2f {
  let h = c.h;
  let w = c.w;
  var d = 0.0;
  var m = 2.0;
  if (c.v < 0.45) {
    d = sdBox(p - vec3f(0.0, h * 0.5, 0.0), vec3f(w.x, h * 0.5, w.y));
    d = min(d, sdBox(p - vec3f(0.0, h - 0.4, 0.0), vec3f(w.x + 0.35, 0.4, w.y + 0.35)));
    let r = min(w.x, w.y) * 0.62;
    d = min(d, max(length(p.xz) - r, abs(p.y - (h + 2.0)) - 2.0));
    let dome = max(length(p - vec3f(0.0, h + 4.0, 0.0)) - r, h + 4.0 - p.y);
    let lan = max(length(p.xz) - r * 0.16, abs(p.y - (h + 4.0 + r + 1.0)) - 1.6);
    let dd = min(dome, lan);
    if (dd < d) { m = 7.0; }
    d = min(d, dd);
  } else if (c.v < 0.78) {
    let hb = h * 0.75;
    d = sdBox(p - vec3f(0.0, hb * 0.5, 0.0), vec3f(w.x, hb * 0.5, w.y));
    let rh = w.y * 0.7;
    let kk = rh / w.y;
    let pl = ((p.y - hb - rh) + kk * abs(p.z)) / sqrt(1.0 + kk * kk);
    let roofd = max(max(pl, hb - 0.05 - p.y), abs(p.x) - w.x);
    if (roofd < d) { m = 11.0; }
    d = min(d, roofd);
    let tw = min(w.x, w.y) * 0.42;
    let tp = p - vec3f(w.x - tw, 0.0, 0.0);
    let th = h * 1.4;
    let tower = sdBox(tp - vec3f(0.0, th * 0.5, 0.0), vec3f(tw, th * 0.5, tw));
    if (tower < d) { m = 2.0; }
    d = min(d, tower);
    let sh = h * 0.8;
    let yy = tp.y - th;
    let sp = (max(abs(tp.x), abs(tp.z)) - tw * (1.0 - yy / sh)) * sh / sqrt(sh * sh + tw * tw);
    let spire = max(max(sp, -yy), yy - sh);
    if (spire < d) { m = 7.0; }
    d = min(d, spire);
  } else {
    d = sdBox(p - vec3f(0.0, h * 0.5, -1.2), vec3f(w.x, h * 0.5, w.y - 1.2));
    d = min(d, sdBox(p - vec3f(0.0, 0.3, 0.0), vec3f(w.x + 0.4, 0.3, w.y + 0.3)));
    let cx = p.x - 2.2 * round(p.x / 2.2);
    let col = max(length(vec2f(cx, p.z - (w.y - 1.0))) - 0.42, max(abs(p.x) - (w.x - 0.3), abs(p.y - h * 0.5) - h * 0.5));
    d = min(d, col);
    let ph = w.x * 0.32;
    let kk = ph / w.x;
    let pl = ((p.y - h - ph) + kk * abs(p.x)) / sqrt(1.0 + kk * kk);
    let ped = max(max(pl, h - p.y), abs(p.z) - w.y);
    d = min(d, ped);
  }
  return vec2f(d, m);
}

fn ruin(p: vec3f, c: Cell) -> vec2f {
  let w = c.w * 0.7;
  let h = c.h;
  let top = h + 3.0 * sin(p.x * 1.1 + c.s * 9.0) + 2.5 * sin(p.z * 1.4 + c.v * 5.0);
  var d = sdBox(p - vec3f(0.0, h * 0.5 + 2.0, 0.0), vec3f(w.x, h * 0.5 + 2.0, w.y));
  d = max(d, (p.y - top) * 0.3);
  d = max(d, -sdBox(p - vec3f(0.0, h * 0.5 + 4.0, 0.0), vec3f(w.x - 0.9, h * 0.5 + 4.0, w.y - 0.9)));
  let wy = p.y - 5.0 * round(p.y / 5.0);
  let slot = max(abs(wy) - 1.3, min(abs(p.x), abs(p.z)) - 0.9);
  d = max(d, -slot);
  return vec2f(d, 8.0);
}

fn organic(p: vec3f, c: Cell) -> vec2f {
  let h = c.h;
  let ph = c.s * 6.2831;
  let amp = (1.0 + 1.0 * c.v) * smoothstep(0.0, 30.0, p.y);
  let q = p.xz - vec2f(sin(p.y * 0.045 + ph), cos(p.y * 0.038 + ph * 1.3)) * amp;
  let r0 = 3.8 + 1.4 * c.v;
  let R = r0 * (1.0 - 0.3 * clamp(p.y / h, 0.0, 1.0)) * (1.0 + 0.07 * sin(p.y * 0.19 + ph));
  let rq = length(q);
  var d = max(rq - R, p.y - h) * 0.8;
  let cap = (length(vec3f(q.x, (p.y - h) * 1.5, q.y)) - r0 * 0.7) / 1.5;
  d = smin(d, cap, 1.5);
  var m = 15.0;
  let sy = p.y - 4.2 * round(p.y / 4.2);
  let slab = max(max((rq - R - 0.85) * 0.8, abs(sy) - 0.22), max(p.y - (h - 0.5), 1.0 - p.y));
  if (slab < d) { m = 13.0; d = slab; }
  return vec2f(d, m);
}

fn industrialSDF(q: vec3f, cell: Cell) -> vec2f {
  let v = cell.v;
  let h = cell.h;
  var d = 1e5;
  var m = 36.0;
  if (v < 0.22) {
    // boiler house with twin banded smokestacks
    d = sdBox(q - vec3f(0.0, 4.0, 0.0), vec3f(8.5, 4.0, 5.5));
    let radial = length(vec2f(abs(q.x) - 4.0, q.z));
    d = min(d, max(radial - mix(1.9, 1.25, clamp(q.y / h, 0.0, 1.0)), max(-q.y, q.y - h)) * 0.95);
  } else if (v < 0.4) {
    // refinery: flare stack, tanks, a pipe run and a burning flare
    d = max(length(q.xz) - 0.9, max(-q.y, q.y - h));
    d = min(d, sdCyl(q - vec3f(5.5, 0.0, 4.0), 2.6, 0.0, 9.0));
    d = min(d, sdCyl(q - vec3f(-5.0, 0.0, -4.5), 3.0, 0.0, 12.0));
    d = min(d, max(length(vec2f(q.y - 3.0, q.z + 4.5)) - 0.5, abs(q.x) - 8.0));
    let fk = 0.85 + 0.15 * sin(driftSeconds() * 11.0 + q.y * 0.9);
    let flame = sdEll(q - vec3f(sin(driftSeconds() * 3.0) * 0.3, h + 0.6 + 2.6 * fk, 0.0), vec3f(0.8, 3.0 * fk, 0.8));
    if (flame < d) { d = flame; m = 37.0; }
  } else if (v < 0.55) {
    // cooling tower: a hyperboloid shell
    let k = (q.y - 0.72 * h) / (0.4 * h);
    d = max(abs(length(q.xz) - 4.0 * sqrt(1.0 + k * k)) - 0.45, max(-q.y, q.y - h)) * 0.8;
  } else if (v < 0.75) {
    // domed storage tanks
    // Three tanks share a profile. Only the closest axis can win.
    let r = rot2(q.xz, -0.5);
    let radius = min(length(r - vec2f(5.0, 0.0)), length(vec2f(r.x + 2.5, abs(r.y) - 4.330127)));
    d = min(max(radius - 3.6, max(-q.y, q.y - (h - 1.8))),
            length(vec2f(radius * 0.5, q.y - (h - 1.8))) - 1.8);
  } else {
    // factory shed with a sawtooth roof
    d = max(sdBox(q - vec3f(0.0, h * 0.5 + 1.0, 0.0), vec3f(9.0, h * 0.5 + 1.0, 8.5)), q.y - (h + 2.2 * fract(q.x / 4.5))) * 0.85;
  }
  return vec2f(d, m);
}

fn spaceportSDF(q: vec3f, cell: Cell) -> vec2f {
  let v = cell.v;
  let h = cell.h;
  var d = sdBox(q - vec3f(0.0, 0.25, 0.0), vec3f(9.4, 0.25, 9.4));
  var m = 40.0;
  if (v < 0.28) {
    // rocket on its pad beside a service tower
    let rq = q - vec3f(-1.5, 0.5, 0.0);
    let bt = h * 0.8;
    var rk = min(sdCyl(rq, 1.7, 0.0, bt), sdCone(rq, 1.7, bt, h));
    // Fold symmetrical pairs once per sample.
    let bq = vec3f(rq.x, rq.y, abs(rq.z) - 2.6);
    rk = min(rk, min(sdCyl(bq, 0.85, 0.0, h * 0.42), sdCone(bq, 0.85, h * 0.42, h * 0.5)));
    let f = abs(rot2(rq.xz, 0.78539816));
    rk = min(rk, sdBox(vec3f(max(f.x, f.y) - 2.3, rq.y - 2.2, min(f.x, f.y)), vec3f(0.9, 2.0, 0.1)));
    let gq = q - vec3f(5.8, 0.0, 0.0);
    let tower = max(sdBox(gq - vec3f(0.0, h * 0.45, 0.0), vec3f(1.6, h * 0.45, 1.6)), 1.25 - max(abs(gq.x), abs(gq.z)));
    d = min(d, min(tower, sdBox(q - vec3f(2.9, h * 0.62, 0.0), vec3f(1.6, 0.3, 0.5))));
    if (rk < d) { d = rk; m = 39.0; }
  } else if (v < 0.43) {
    // empty pad with a flame trench and two light masts (launches rise from here)
    d = max(d, -sdBox(q - vec3f(0.0, 0.5, 0.0), vec3f(2.2, 0.6, 7.0)));
    d = min(d, min(sdCyl(q - vec3f(7.5, 0.0, 7.5), 0.3, 0.0, 12.0), sdCyl(q - vec3f(-7.5, 0.0, -7.5), 0.3, 0.0, 12.0)));
  } else if (v < 0.63) {
    // landed freighter: slab hull, bridge block, cargo pods, engines and landing legs
    let sq = q - vec3f(0.0, 9.5, 0.0);
    var hull = sdBox(sq, vec3f(8.2, 3.0, 4.4)) - 0.6;
    hull = min(hull, sdBox(sq - vec3f(5.4, 2.4, 0.0), vec3f(2.6, 2.2, 3.0)) - 0.4);
    hull = min(hull, sdBox(sq - vec3f(-2.5, -2.6, 0.0), vec3f(4.6, 1.8, 5.4)) - 0.3);
    for (var i = 0; i < 3; i++) {
      let eq = sq - vec3f(-9.0, select(0.0, select(-1.6, 1.6, i == 2), i > 0), select(0.0, select(-2.4, 2.4, i == 2), i > 0));
      hull = min(hull, max(length(eq.yz) - 1.2, abs(eq.x) - 1.2));
    }
    hull = min(hull, sdSeg(vec3f(abs(q.x), q.y, abs(q.z)), vec3f(5.5, 7.0, 3.8), vec3f(6.325, 0.5, 4.75)) - 0.35);
    if (hull < d) { d = hull; m = 39.0; }
  } else if (v < 0.78) {
    // hangar vault
    let arch = max(max(length(q.yz) - 8.4, abs(q.x) - 9.0), -q.y);
    if (arch < d) { d = arch; m = 36.0; }
  } else if (v < 0.9) {
    // radar dish sweeping slowly
    d = min(d, sdCyl(q, 1.2, 0.0, 11.0));
    let dq = rotY(q - vec3f(0.0, 13.0, 0.0), driftSeconds() * 0.25);
    let tq = vec3f(dq.x * 0.82 - dq.y * 0.57, dq.x * 0.57 + dq.y * 0.82, dq.z);
    let dish = max(abs(length(tq - vec3f(0.0, 9.0, 0.0)) - 10.5) - 0.2, tq.y - 1.5);
    d = min(d, max(dish, length(tq.xz) - 7.5));
    m = 36.0;
  } else {
    // control tower
    d = min(d, sdCyl(q, 2.2, 0.0, 31.0));
    let cab = sdCyl(q, 4.4 - max(q.y - 33.0, 0.0) * 0.4, 30.0, 35.0);
    if (cab < d) { d = cab; m = 39.0; }
    d = min(d, sdCyl(q, 0.12, 35.0, 41.0));
  }
  return vec2f(d, m);
}

fn pyramidSDF(q: vec3f, h: f32) -> vec2f {
  let d = max((max(abs(q.x), abs(q.z)) - 9.3 * (1.0 - q.y / h)) * 0.7, max(-q.y, q.y - h));
  return vec2f(d, 41.0);
}

fn cellSDF(q: vec3f, cell: Cell) -> vec2f {
  let p = q - vec3f(cell.off.x, 0.0, cell.off.y);
  var r: vec2f;
  switch cell.typ {
    case 1: { r = modern(p, cell); }
    case 2: { r = historic(p, cell); }
    case 3: {
      // Retain the central crystal and blended base. The satellite
      // clusters in Drift's gardens are outside this district.
      let xz = rot2(p.xz, p.y * (cell.v - 0.5) * 0.02);
      let radius = (3.4 + 2.0 * cell.s) * (1.0 + 0.03 * sin(p.y * 0.3 + f32(cell.seed & 7)));
      let tower = sdCrystal(vec3f(xz.x, p.y, xz.y), radius, cell.h) * 0.85;
      return vec2f(smin(tower, sdEll(p, vec3f(7.5, 4.0, 7.5)), 3.0), 3.0);
    }
    case 4: { return ruin(p, cell); }
    case 8: { return organic(p, cell); }
    case 9: { return industrialSDF(q, cell); }
    case 10: { return spaceportSDF(q, cell); }
    case 13: { return pyramidSDF(q, cell.h); }
    default: { return vec2f(1e5, -1.0); }
  }
  if (cell.roof == 1) {
    let base = select(0.0, cell.h * select(1.0, 1.06, cell.v < 0.4) - 2.0, cell.typ == 1);
    let height = select(1.1 * cell.h + 6.0, 5.0 + 0.12 * cell.h, cell.typ == 1);
    let y = p.y - base;
    let xz = rot2(p.xz, y * 0.01);
    let crown = sdCrystal(vec3f(xz.x, y, xz.y), 1.7, height) * 0.85;
    if (crown < r.x) { r = vec2f(crown, 3.0); }
  }
  return r;
}
`
