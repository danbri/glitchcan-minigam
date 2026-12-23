// pulses at the recorded times and pitch knots, for the fit of the irregularity
import {readFileSync,writeFileSync} from 'node:fs'
import {Prosody,rng} from '/home/user/wt-pros/geckopeach/src/prosody.js'
const K=JSON.parse(readFileSync('irrin.json')),L=JSON.parse(readFileSync('irrset.json')),P=Object.create(Prosody.prototype)
writeFileSync('irrout.json',JSON.stringify(L.map(irr=>K.map((k,i)=>P.pulses(k.phones,k.knots,k.dur,rng(i),{irr}).pulses))))
