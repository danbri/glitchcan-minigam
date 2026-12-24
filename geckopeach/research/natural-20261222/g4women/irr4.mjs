// Pulses at the recorded times and pitch, for irr4.py.   node irr4.mjs <scratch>
import { readFileSync, writeFileSync } from 'node:fs'
import { Prosody, rng } from '../../../src/prosody.js'
const S = process.argv[2], K = JSON.parse(readFileSync(S + '/irrin.json')), L = JSON.parse(readFileSync(S + '/irrset.json')), P = Object.create(Prosody.prototype)
P.q = {}
writeFileSync(S + '/irrout.json', JSON.stringify(L.map((irr) => K.map((k, i) => P.pulses(k.phones, k.knots, k.dur, rng(i), { irr }).pulses))))
