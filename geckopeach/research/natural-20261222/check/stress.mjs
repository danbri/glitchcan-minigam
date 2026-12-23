// The page under faults, headless Chromium, phone sizes.  node stress.mjs <repo root>
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright')
const root=process.argv[2], T={html:'text/html',js:'text/javascript',json:'application/json',css:'text/css',txt:'text/plain',mp3:'audio/mpeg'}
let miss=null, delay=0
const srv=createServer((q,r)=>{const p=decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html');const f=()=>{try{if(miss&&p.includes(miss))throw 0;const b=readFileSync(root+p);r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream','cache-control':'no-store'});r.end(b)}catch{r.writeHead(404);r.end()}};delay&&/data\//.test(p)?setTimeout(f,delay):f()}).listen(0)
const U=`http://localhost:${srv.address().port}/geckopeach/`
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome',args:['--no-sandbox','--autoplay-policy=user-gesture-required']})
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);c||fails++}
const open=async(w=390,h=844,q='')=>{const x=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await x.newPage();p.err=[];p.on('pageerror',e=>p.err.push(e.message))
 await p.addInitScript(()=>{const k=AudioNode.prototype.connect;window.__a=[];AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode){const n=this.context.createAnalyser();n.fftSize=2048;k.call(this,n);__a.push(n)}return k.call(this,d,...a)};window.__pk=()=>Math.max(0,...__a.map(n=>{const x=new Float32Array(2048);n.getFloatTimeDomainData(x);return Math.max(...x.map(Math.abs))}))})
 await p.goto(U+q);p.pk=async(ms)=>{let m=0;for(let t=0;t<ms;t+=40){m=Math.max(m,await p.evaluate(()=>__pk()));await p.waitForTimeout(40)}return m};p.st=()=>p.textContent('#status');return p}
let p
for(const w of [320,360,390,768]){p=await open(w,700,'?voice=man2');const o=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);ok(o[0]<=o[1],`width ${w}: no sideways scroll (${o})`);if(w===320)await p.screenshot({path:process.argv[3]});await p.context().close()}
miss='net-man2.bin';p=await open(390,844,'?voice=man2');await p.tap('#speak');await p.waitForTimeout(1500);ok(/Could not load/.test(await p.st()),'weights missing: '+await p.st());console.log('     page errors',p.err)
miss=null;await p.tap('#speak');ok(await p.pk(3000)>.02,'the next press loads again and speaks: '+await p.st());await p.context().close()
miss='net-man2.bin';p=await open();await p.selectOption('#voice','man2');await p.selectOption('#voice','man');await p.tap('#speak');ok(await p.pk(3000)>.02,'present man speaks although the weights are missing');await p.context().close();miss=null
miss='spoken.js';p=await open();await p.tap('#speak');ok(await p.pk(3000)>.02,'present man speaks when a module of the trial voice does not load or parse; errors '+p.err+' status '+await p.st());await p.context().close();miss=null
delay=3000;p=await open(390,844,'?voice=man2');await p.tap('#speak');await p.waitForTimeout(500);await p.tap('#stop');ok(await p.pk(6000)<.002,'Stop while the voice loads: stays silent');await p.context().close()
p=await open(390,844,'?voice=man2');await p.tap('#speak');await p.waitForTimeout(300);await p.selectOption('#voice','man');const q=await p.pk(6000);ok(q<.002,'change to man while man 2 loads: man 2 does not speak; peak '+q.toFixed(3));await p.context().close();delay=0
p=await open(390,844,'?voice=man2');for(let i=0;i<8;i++)await p.tap('#speak');ok(await p.pk(2000)>.02&&!p.err.length,'8 quick presses: speaks, errors '+p.err);await p.tap('#stop');await p.waitForTimeout(300);ok(await p.pk(500)<.002,'Stop after 8 presses: silent')
await p.fill('#text','');await p.tap('#speak');await p.waitForTimeout(300);ok(!p.err.length,'empty text: no error '+p.err)
await p.fill('#text','Привет 🐥');await p.tap('#speak');await p.waitForTimeout(300);ok(!p.err.length,'text with no English word: no error '+p.err)
await p.fill('#text','One two three four five six seven eight nine ten.');await p.tap('#speak');await p.waitForTimeout(700);await p.selectOption('#voice','woman');await p.waitForTimeout(300);ok(await p.pk(600)<.002,'change to woman while man 2 speaks: man 2 stops');await p.tap('#speak');ok(await p.pk(2500)>.02&&!p.err.length,'woman speaks after that, errors '+p.err)
await p.context().close();await b.close();srv.close();console.log(fails,'failed')
