// WebKitGTK through WebKitWebDriver: node wk.mjs <page url> <voice> ; one press, what goes to the destination
const [url, voice, wait='9000'] = process.argv.slice(2), D='http://127.0.0.1:4455'
const c = async (m, p, b) => { const r = await fetch(D + p, { method: m, body: b === undefined ? undefined : JSON.stringify(b) }); const j = await r.json(); if (j.value?.error) throw new Error(j.value.error + ' ' + j.value.message); return j.value }
const s = await c('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation', ...(process.env.ARGS ? process.env.ARGS.split(' ') : [])] } } } })
const S = '/session/' + s.sessionId, ex = (script, args = []) => c('POST', S + '/execute/sync', { script, args })
try {
  await c('POST', S + '/window/rect', { width: 390, height: 844 })
  await c('POST', S + '/url', { url }); await new Promise(r => setTimeout(r, 1500))
  console.log(s.capabilities.browserName, s.capabilities.browserVersion, await ex('return navigator.userAgent'))
  await ex(`window.__err=[];addEventListener('error',e=>__err.push(e.message));addEventListener('unhandledrejection',e=>__err.push('rej '+e.reason));
   window.__rec=[];const k=AudioNode.prototype.connect;const code="registerProcessor('tap',class extends AudioWorkletProcessor{process(i){const x=i[0][0];let p=0;if(x)for(const v of x)p=Math.max(p,Math.abs(v));this.port.postMessage(p);return true}})";const u=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode){const r={ctx:this.context,p:[],t0:0};__rec.push(r);this.context.audioWorklet.addModule(u).then(()=>{const n=new AudioWorkletNode(this.context,'tap');n.port.onmessage=e=>{r.p.push(e.data);if(e.data>2e-3&&!r.first)r.first=performance.now()};k.call(this,n);k.call(n,d)})}return k.call(this,d,...a)}`)
  const el = async (q) => Object.values(await c('POST', S + '/element', { using: 'css selector', value: q }))[0]
  const v = await el('#voice'); await ex(`const v=document.getElementById('voice');v.value='${voice}';v.dispatchEvent(new Event('change'));document.getElementById('text').value='The rain stopped before noon. Did you hear the birds?';document.getElementById('speak').addEventListener('click',()=>window.__click=performance.now(),{capture:true})`)
  const look = async (n) => console.log(n, JSON.stringify(await ex(`return {status:document.getElementById('status').textContent,phones:document.getElementById('phones').textContent.slice(0,40),act:navigator.userActivation&&[navigator.userActivation.isActive,navigator.userActivation.hasBeenActive],rec:__rec.map(r=>({state:r.ctx.state,fs:r.ctx.sampleRate,blocks:r.p.length,loud:r.p.filter(x=>x>2e-3).length,peak:Math.max(0,...r.p),first:r.first&&Math.round(r.first-__click)})),err:__err}`)))
  const sp = await el('#speak')
  await c('POST', S + `/element/${sp}/click`, {}); await new Promise(r => setTimeout(r, +wait)); await look('press 1')
  await c('POST', S + `/element/${sp}/click`, {}); await new Promise(r => setTimeout(r, 6000)); await look('press 2')
} finally { await c('DELETE', S) }
