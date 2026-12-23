import { readFileSync } from 'node:fs'
const g='/home/user/wt-chk/geckopeach', m=(f)=>import(`${g}/src/${f}`), rd=(p)=>readFileSync(`${g}/data/${p}`)
const [{loadLexicon,textToPhrases,wordVariants},{spoken},{VOICES,vowelsFor},{NetModel,NetScore,fill},{Prosody},{timedSentences}]=await Promise.all(['g2p.js','spoken.js','voices.js','net-voice.js','prosody.js','net-timing.js'].map(m))
loadLexicon(rd('cmudict.txt').toString());const V=VOICES.man,T=vowelsFor(JSON.parse(rd('vowels.json')),V),P=new Prosody(JSON.parse(rd('prosody-man.json'))),b=rd('net-man2.bin'),M=new NetModel(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),R={}
for(const q of Object.values(JSON.parse(readFileSync(g+'/research/natural-20261222/check/texts-c.json')))){const s=timedSentences(P,textToPhrases(spoken(q.text,(w)=>wordVariants(w).length>0)),V,T,{}),S=new NetScore(M,s.sentences,s.total,s.gci,48000),c=S.empty();let k;while((k=S.next(50)))fill(c,S.names,k);for(const n of S.names)for(const x of c.tracks[n]){const r=R[n]??=[1e9,-1e9];r[0]=Math.min(r[0],x);r[1]=Math.max(r[1],x)}}
for(const [k,v] of Object.entries(R))console.log(k,v.map(x=>+x.toFixed(3)).join(' .. '))
