// node server.mjs <root> <port> <delay ms for data and dictionary> ; ?nothing
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib'
const [root, port, delay='0', miss=''] = process.argv.slice(2)
const T = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain', mp3: 'audio/mpeg' }
createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'
  const send = () => { try { if (miss && p.includes(miss)) throw 0; const b = readFileSync(root + p); const z = !p.endsWith('.mp3'); r.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store', ...(z ? { 'content-encoding': 'gzip' } : {}) }); r.end(z ? gzipSync(b) : b) } catch { r.writeHead(404); r.end() } }
  /\/data\//.test(p) && +delay ? setTimeout(send, +delay) : send() }).listen(+port)
