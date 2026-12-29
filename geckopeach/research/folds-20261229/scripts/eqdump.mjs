// The equaliser of a network file as taps at 48 kHz.   node eqdump.mjs <net.bin> <out.json> [voice]
import { readFileSync, writeFileSync } from 'node:fs'
import { NetModel } from '../../../src/net-voice.js'
const b = readFileSync(process.argv[2]), M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), process.argv[4])
writeFileSync(process.argv[3], JSON.stringify([...M.parts(48000).filters.eq]))
