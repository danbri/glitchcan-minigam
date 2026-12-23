// When the skin of the face must be made again, and which part of its points must go to the GPU. Pure data, tests/ana-speed.test.js. Numbers: docs/one-platform.md, "Speed".

/** Tells if the skin of a face (faces/face.js) moved enough to see since the last call that said yes: muscles, jaw and lids. The eyeballs turn without the skin. */
export function skinWatch(face, least = 0.008) {
  let last = null
  return () => {
    const { jaw: j, eyes, pull, q } = face, now = [j.open, 50 * j.thrust, 50 * j.side, ...eyes.flatMap((e) => [e.up, e.low])]
    for (const { m, i } of pull) now.push(q[2 * i] / m.Fu, q[2 * i + 1] / m.Fu)
    if (last && now.every((v, k) => Math.abs(v - last[k]) <= least)) return false
    last = now; return true
  }
}

/**
 * Sends only the points that changed. data: the numbers of all points; wide: numbers in a point; least: a smaller change waits;
 * send(from, count): in numbers. Points go in blocks, and blocks with a small gap between them go together, so that there are few calls.
 */
export function changedPoints(data, wide, least, { block = 64, gap = 3 } = {}) {
  const step = block * wide; let sent = null
  return (send) => {
    if (!sent) { sent = data.slice(); send(0, data.length); return data.length }
    let from = -1, to = -1, count = 0
    const flush = () => { if (from >= 0) { send(from, to - from); count += to - from; sent.set(data.subarray(from, to), from) } from = -1 }
    for (let o = 0; o < data.length; o += step) {
      const end = Math.min(data.length, o + step); let moved = false
      for (let i = o; i < end; i++) if (Math.abs(data[i] - sent[i]) > least) { moved = true; break }
      if (!moved) continue
      if (from >= 0 && o - to > gap * step) flush()
      if (from < 0) from = o
      to = end
    }
    flush(); return count
  }
}

/** Is there time for work that can wait? No in the first seconds of a page and for a while after slow pictures. */
export function spareTime({ first = 6000, after = 2000, slow = 40, clock = () => performance.now() } = {}) {
  const begun = clock(); let last = null, bad = begun
  return {
    /** Each picture. */
    picture() { const now = clock(); if (last !== null && now - last > slow) bad = now; last = now },
    get now() { const t = clock(); return last !== null && t - begun >= first && t - bad >= after && t - last <= slow },
  }
}
