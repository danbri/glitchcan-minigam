// The mouth of the face from the tongue gym (../tonguegym/, Rust as WebAssembly): one body that says vowel, stop, vowel. The jaw is one bone in both models, so the
// face takes its angle; the lips take the muscle activations. Choice: the gym counts its angle from teeth that touch with the lips 4.5 mm open, so 0.085 rad is taken off.
const GYM = new URL('../tonguegym/', import.meta.url), ACT = 48, JAW = 14, SHUT = 10, OPEN = 11, OFF = .085
export async function tongue() {
  const get = async f => { const r = await fetch(new URL(f, GYM)); if (!r.ok) throw Error(f); return r.arrayBuffer() }, [code, policy] = await Promise.all([get('tonguegym.wasm?v=3'), get('policy.bin?v=3')]); return start((await WebAssembly.instantiate(code, {})).instance.exports, policy)
}
export function start(w, policy) {
  const p = w.alloc(policy.byteLength); new Uint8Array(w.memory.buffer).set(new Uint8Array(policy), p); w.init(p, policy.byteLength); w.wet(1); w.body(1, 0, 0); let s; const tick = () => { s = new Float32Array(w.memory.buffer, w.tick(), 600) }; for (let i = 0; i < 60; i++) tick(); let owed = 0, on = false, after = 0
  return { /** Vowel 0 to 7 (IY IH EH AE AA AO UH UW), stop 0 to 2 (b d g). */ say(v1, c, v2) { w.say(v1, c, v2, 0, 14, 1); on = true; after = 0 }, get speaking() { return on }, get state() { return s },
    /** After dt seconds: the `mouth` signal of drive.js, or null when the word is over. */
    step(dt) { if (!on) return null; owed += dt * 100; while (owed >= 1) { owed--; tick(); if (s[1]) after++ } if (after > 25) { on = false; return null } const a = i => s[ACT + i]; return { jaw: Math.max(0, s[JAW] - OFF), shut: Math.min(1, 4.2 * a(SHUT)), open: Math.min(1, 2.2 * a(OPEN)), round: Math.min(.8, 1.0 * Math.max(0, s[19]) * (a(SHUT) > .02 ? .6 : 0)) } } }
}
