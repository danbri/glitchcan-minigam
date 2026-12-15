// What every scene pass writes: linear light into a float target (HDR), or display levels into the 8-bit
// swap-chain format (the Quest tier and devices with no float target). The compositor's finish node (gpu-finish.js)
// turns the linear image into display levels once, with the tone map and grade of the look
// (docs/compositor-20261215.md, section 13). One WGSL block per stage kind, put into each scene shader:
//   sceneOut(d)        a display-encoded colour (sRGB levels, may be over 1) -> the target
//   sceneOutLinear(x)  linear light -> the target
//   sceneLinear(t)     a value read back from a scene target (the water mirror) -> linear light
//   sceneDisplay(t)    the same -> display levels
// Shaders keep their own maths (most work in display levels after their own encode); only the last step changes.

/**
 * The scene target of a stage. hdr: a float target. format: the texture format (rg11b10ufloat where the adapter can
 * render to it: 4 bytes a pixel as the 8-bit target, no alpha; else rgba16float: 8 bytes). The Quest tier keeps
 * the 8-bit target (its tile memory and bandwidth; the finish there only grades).
 */
export function sceneTarget({ tier = 'desktop', displayFormat = 'bgra8unorm', features = null } = {}) {
  if (tier === 'quest') return { hdr: false, format: displayFormat, bytes: 4, why: 'quest tier: 8-bit target, highlights clip; the finish grades only' }
  const small = !!features?.has?.('rg11b10ufloat-renderable')
  return small
    ? { hdr: true, format: 'rg11b10ufloat', bytes: 4, why: 'float target, 32 bits a pixel (rg11b10ufloat-renderable)' }
    : { hdr: true, format: 'rgba16float', bytes: 8, why: 'float target, 64 bits a pixel (no rg11b10ufloat-renderable)' }
}

const SRGB = /* wgsl */ `
fn sceneEncode(x: vec3f) -> vec3f {
  let c = max(x, vec3f(0.0));
  return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3f(0.0031308));
}
fn sceneDecode(x: vec3f) -> vec3f {
  let c = max(x, vec3f(0.0));
  return select(pow((c + 0.055) / 1.055, vec3f(2.4)), c / 12.92, c <= vec3f(0.04045));
}`

/** The WGSL block for a stage whose scene target is hdr (true) or 8-bit display (false). */
export function sceneOutputWGSL(hdr) {
  return hdr
    ? SRGB +
        /* wgsl */ `
// Linear light in a float target. 60000 keeps a float16 or 11-bit float finite.
fn sceneOutLinear(x: vec3f) -> vec3f { return clamp(x, vec3f(0.0), vec3f(60000.0)); }
fn sceneOut(d: vec3f) -> vec3f { return sceneOutLinear(sceneDecode(d)); }
fn sceneLinear(t: vec3f) -> vec3f { return t; }
fn sceneDisplay(t: vec3f) -> vec3f { return sceneEncode(t); }
`
    : SRGB +
        /* wgsl */ `
// Display levels in the 8-bit target (the store clips at 1).
fn sceneOutLinear(x: vec3f) -> vec3f { return sceneEncode(x); }
fn sceneOut(d: vec3f) -> vec3f { return d; }
fn sceneLinear(t: vec3f) -> vec3f { return sceneDecode(t); }
fn sceneDisplay(t: vec3f) -> vec3f { return t; }
`
}

/** Whether a scene format is a float (linear light) target. */
export const isHdrFormat = (format) => /float/.test(String(format))
