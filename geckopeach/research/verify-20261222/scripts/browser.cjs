const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path')
const root=process.argv[2]; const mt={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.txt':'text/plain'}
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';const f=path.join(root,u);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(d)})})
srv.listen(0,'127.0.0.1',async()=>{const base='http://127.0.0.1:'+srv.address().port+'/geckopeach/'
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--no-sandbox']})
for(const pg of ['index.html','bench.html']){const p=await b.newPage({viewport:{width:390,height:844}});const err=[]
p.on('pageerror',e=>err.push('PE '+e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text().slice(0,160)+' '+(m.location().url||'')))
await p.addInitScript(()=>{const C=AudioNode.prototype.connect;window.__an=null;AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode&&!window.__an){const an=d.context.createAnalyser();an.fftSize=2048;window.__an=an;C.call(this,an);window.__pk=0;window.__e=0;window.__nan=0;const B=new Float32Array(2048);setInterval(()=>{an.getFloatTimeDomainData(B);let m=0;for(const x of B){if(!Number.isFinite(x))window.__nan++;m=Math.max(m,Math.abs(x))}window.__pk=Math.max(window.__pk,m)},20)}return C.call(this,d,...a)}
const P=window.AudioWorkletNode;window.AudioWorkletNode=class extends P{constructor(...a){super(...a);window.__wk=this;window.__ended=0;window.__loads=[];window.__pe=0;this.onprocessorerror=()=>window.__pe++;this.port.addEventListener('message',e=>{if(e.data.type==='ended')window.__ended++;if(e.data.type==='load')window.__loads.push(e.data.ms)});this.port.start()}}})
await p.goto(base+pg);await p.waitForTimeout(1000)
const opts=await p.$$eval('#voice option',o=>o.map(x=>x.value)); console.log(pg,'voices',opts.join())
for(const v of opts)for(const bk of (pg==='index.html'?['tube','formant','hybrid']:['tube'])){await p.selectOption('#voice',v);await p.selectOption('#backend',bk)
await p.evaluate(()=>{window.__pk=0;window.__loads&&(window.__loads.length=0);window.__e0=window.__ended||0})
await p.click(pg==='index.html'?'#speak':'#gecko'); let r;for(let i=0;i<120;i++){await p.waitForTimeout(100);r=await p.evaluate(()=>({pk:window.__pk,end:(window.__ended||0)-window.__e0,loads:window.__loads,nan:window.__nan,pe:window.__pe}));if(r.end>0)break}
console.log(pg,v,bk,'peak',r.pk?.toFixed(3),'ended',r.end,'load ms/s',r.loads?.map(x=>x.toFixed(0)).join(' '),'nan',r.nan,'procerr',r.pe)}
if(pg==='index.html'){for(const v of ['man','man168','girl']){await p.selectOption('#backend','tube');await p.selectOption('#voice',v);await p.evaluate(()=>{window.__pk=0;window.__e0=window.__ended});await p.click('#sing');let r;for(let i=0;i<200;i++){await p.waitForTimeout(100);r=await p.evaluate(()=>({pk:window.__pk,end:window.__ended-window.__e0}));if(r.end)break}console.log('sing',v,JSON.stringify(r))}
await p.screenshot({path:path.join(__dirname,'hub.png')})}
console.log(pg,'errors',err.length,err.slice(0,6));await p.close()}
for(const pg of ['train.html','wer-history.html']){const p=await b.newPage();const err=[];p.on('pageerror',e=>err.push('PE '+e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text().slice(0,160)));await p.goto(base+pg);await p.waitForTimeout(3000);console.log(pg,'errors',err.length,err.slice(0,4),(await p.innerText('body')).length);await p.close()}
await b.close();srv.close()})
