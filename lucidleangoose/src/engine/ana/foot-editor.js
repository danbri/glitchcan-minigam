// Between an editor and the feet in the picture (feet.js): the newest list of toes goes to the worker, and only the bricks that changed come back.
import FootWorker from './foot-worker.js?worker'

/** stored, deep: as createFootLive(). show({ bricks, map, nails }): puts them on the GPU. */
export function createFootEditor(stored, deep, show) {
  const worker = new FootWorker(), stats = { edits: 0, shown: 0, bricks: 0, work: 0, delay: 0, warm: false }; let ready = false, busy = false, next = null, asked = 0, settled = []
  const send = () => { if (!ready || busy || !next) return; busy = true; asked = next.at; worker.postMessage({ toes: next.toes }); next = null }
  worker.onmessage = ({ data }) => {
    if (data.warm) { stats.warm = true; return }
    if (data.ready) ready = true
    else { busy = false; show(data); stats.shown++; stats.bricks = data.bricks.length; stats.work = data.ms; stats.delay = performance.now() - asked }
    send(); if (!busy && !next) settled.splice(0).forEach((f) => f(stats))
  }
  worker.onerror = (e) => console.error('Live foot: ' + e.message)
  worker.postMessage({ stored: { lo: stored.lo, band: stored.band, size: stored.size, map: stored.map, kept: stored.kept }, deep })
  return {
    stats,
    /** A whole list of toes (toeOf() of foot-doc.js). A list that waits is replaced: a fast drag shows the newest one. */
    set(toes) { next = { toes, at: performance.now() }; stats.edits++; send() },
    settled: () => new Promise((yes) => (busy || next ? settled.push(yes) : yes(stats))),
    close: () => worker.terminate(),
  }
}
