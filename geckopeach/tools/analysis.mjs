// Offline analysis helpers for Geckopeach checks: LPC formants and WAV output.
// Used by check.mjs and train-vowels.mjs. Method: autocorrelation LPC
// (Levinson-Durbin) on a pre-emphasised, Hann-windowed frame, then the peaks
// of the LPC envelope. See the geckopeach skill, "Checks".
import { writeFileSync } from 'node:fs'

export function lpc(x, order) {
  const r = new Float64Array(order + 1)
  for (let k = 0; k <= order; k++) {
    let s = 0
    for (let i = k; i < x.length; i++) s += x[i] * x[i - k]
    r[k] = s
  }
  r[0] *= 1.0001
  const a = new Float64Array(order + 1)
  a[0] = 1
  let e = r[0]
  for (let i = 1; i <= order; i++) {
    let acc = r[i]
    for (let j = 1; j < i; j++) acc += a[j] * r[i - j]
    const k = -acc / e
    const prev = a.slice()
    for (let j = 1; j < i; j++) a[j] = prev[j] + k * prev[i - j]
    a[i] = k
    e *= 1 - k * k
  }
  return a
}

// Formants of a mono frame at rate fs (decimated to ~11 kHz first).
export function lpcFormants(sig, fs, { from = 0, len = 0.2, count = 4 } = {}) {
  const dec = Math.max(1, Math.round(fs / 11025))
  const fsd = fs / dec
  const start = Math.round(from * fs)
  const n = Math.round(len * fsd)
  const x = new Float64Array(n)
  let prev = 0
  for (let i = 0; i < n; i++) {
    let s = 0
    for (let d = 0; d < dec; d++) s += sig[start + i * dec + d] || 0
    s /= dec
    x[i] = s - 0.97 * prev
    prev = s
  }
  for (let i = 0; i < n; i++) x[i] *= 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))
  const order = 2 + Math.round(fsd / 1000)
  const a = lpc(x, order)
  const out = []
  let m2 = -Infinity
  let m1 = -Infinity
  for (let f = 150; f < fsd / 2 - 100; f += 5) {
    let re = 0
    let im = 0
    for (let k = 0; k <= order; k++) {
      re += a[k] * Math.cos((2 * Math.PI * f * k) / fsd)
      im -= a[k] * Math.sin((2 * Math.PI * f * k) / fsd)
    }
    const m = -10 * Math.log10(re * re + im * im)
    // Interior peaks only, above 200 Hz: below that the strong first
    // harmonic of a low voice pulls an LPC pole.
    if (m2 > -Infinity && m1 > m2 && m1 >= m && f - 5 >= 200) out.push(f - 5)
    if (out.length >= count) break
    m2 = m1
    m1 = m
  }
  return out
}

export function writeWav(path, sig, fs) {
  const n = sig.length
  const buf = Buffer.alloc(44 + n * 2)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + n * 2, 4)
  buf.write('WAVEfmt ', 8)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(fs, 24)
  buf.writeUInt32LE(fs * 2, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sig[i] * 32767))), 44 + i * 2)
  writeFileSync(path, buf)
}

// Spectrogram as a greyscale PNG (time across, 0..maxHz up), with segment
// labels as tick marks along the bottom row. For checks by eye.
import { deflateSync } from 'node:zlib'
export function spectrogramPng(path, sig, fs, { maxHz = 8000, hop = 0.004, win = 0.012, height = 256, segments = [] } = {}) {
  const N = 1 << Math.ceil(Math.log2(win * fs))
  const H = Math.round(hop * fs)
  const cols = Math.floor((sig.length - N) / H)
  const bins = Math.floor((maxHz / fs) * N)
  const img = new Uint8Array(cols * height)
  const re = new Float64Array(N)
  const im = new Float64Array(N)
  let top = -Infinity
  const db = new Float32Array(cols * height)
  for (let c = 0; c < cols; c++) {
    for (let i = 0; i < N; i++) {
      re[i] = (sig[c * H + i] - (sig[c * H + i - 1] || 0) * 0.95) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N))
      im[i] = 0
    }
    fft(re, im)
    for (let y = 0; y < height; y++) {
      const b = Math.floor((y / height) * bins)
      const v = 10 * Math.log10(re[b] * re[b] + im[b] * im[b] + 1e-20)
      db[(height - 1 - y) * cols + c] = v
      if (v > top) top = v
    }
  }
  for (let i = 0; i < db.length; i++) img[i] = 255 - Math.max(0, Math.min(255, ((db[i] - (top - 70)) / 70) * 255))
  for (const s of segments) {
    const c = Math.round(s.t0 / hop)
    for (let y = height - 8; y < height; y++) if (c < cols) img[y * cols + c] = 0
  }
  writePng(path, img, cols, height)
}

function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len
    for (let i = 0; i < n; i += len) {
      for (let j = 0; j < len / 2; j++) {
        const wr = Math.cos(a * j)
        const wi = Math.sin(a * j)
        const ur = re[i + j]
        const ui = im[i + j]
        const vr = re[i + j + len / 2] * wr - im[i + j + len / 2] * wi
        const vi = re[i + j + len / 2] * wi + im[i + j + len / 2] * wr
        re[i + j] = ur + vr
        im[i + j] = ui + vi
        re[i + j + len / 2] = ur - vr
        im[i + j + len / 2] = ui - vi
      }
    }
  }
}

function writePng(path, gray, w, h) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
  })
  const crc = (buf) => {
    let c = 0xffffffff
    for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length)
    const td = Buffer.concat([Buffer.from(type), data])
    const c = Buffer.alloc(4)
    c.writeUInt32BE(crc(td))
    return Buffer.concat([len, td, c])
  }
  const raw = Buffer.alloc((w + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w + 1)] = 0
    for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = gray[y * w + x]
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 0
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]))
}
