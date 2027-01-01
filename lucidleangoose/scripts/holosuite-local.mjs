// Optional terminal transport for the existing page tools. Never opens a
// browser debugging port. Only this process's stdin can enqueue a command.
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFileSync,mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createInterface} from 'node:readline'
import {execFileSync} from 'node:child_process'

const allowed=['balance','stance','trial','edit','neural','push','rewind','trace','muscles','joints']
export function command(line){
  const request=JSON.parse(line)
  if(!Array.isArray(request)||!allowed.includes(request[0])||request.length>2)
    throw Error('Expected ["tool", {arguments}]')
  const [name,args={}]=request
  if(!args||typeof args!=='object'||Array.isArray(args))throw Error('Expected an argument object')
  return {name,args}
}

async function connect(){
  const key=location.hash.slice(1)
  if(!key)return
  const rpc=async msg=>{
    const r=await fetch('/session',{method:'POST',headers:{'X-Lab':key},body:JSON.stringify(msg)})
    if(!r.ok)throw Error('Local Holosuite session ended')
    return r.json()
  }
  const info=(await navigator.gpu?.requestAdapter())?.info
  const tab=crypto.randomUUID()
  // Use Holosuite's Capture button. Route this one stage export back to
  // the terminal instead of triggering a browser download. No desktop access.
  async function frame(){
    const stage=document.querySelector('#stage')
    const button=document.querySelector('[data-action="capture"]')
    if(!stage||!button||document.hidden)throw Error('Holosuite stage unavailable')
    const blob=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{
        delete stage.toBlob
        reject(Error('Capture timed out'))
      },15000)
      stage.toBlob=()=>{
        clearTimeout(timer)
        delete stage.toBlob
        stage.toBlob(resolve,'image/png')
      }
      button.click()
    })
    if(!blob)throw Error('Empty frame')
    const response=await fetch('/frame',{method:'POST',headers:{'X-Lab':key,'X-Tab':tab},body:blob})
    if(!response.ok)throw Error('Frame rejected')
    return {structuredContent:await response.json()}
  }
  await rpc({tab,type:'adapter',vendor:info?.vendor,architecture:info?.architecture,fallback:info?.isFallbackAdapter})
  while(!document.getElementById('device')?.classList.contains('connected'))
    await new Promise(r=>setTimeout(r,500))
  await rpc({tab,type:'ready',tools:window.holosuite.list(),native:!!navigator.modelContext})
  while(true){
    const cmd=await rpc({tab,type:'next',visible:!document.hidden})
    if(cmd.name){
      try{
        const reply=cmd.name==='frame'?await frame():await window.holosuite.call('holosuite_'+cmd.name,cmd.args)
        await rpc({tab,type:'result',cmd,ok:!reply.isError,data:reply.structuredContent??reply.content})
      }catch(e){
        await rpc({tab,type:'result',cmd,ok:false,data:e.message})
      }
    }else await new Promise(r=>setTimeout(r,400))
  }
}

if(import.meta.main){
  const port=Number(process.env.PORT||8123)
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local port')
  const build=process.argv.includes('--build')
  const root=new URL(build?'../dist/holosuite/':'../../ana-preview/holosuite/',import.meta.url)
  const secret=randomBytes(24).toString('hex')
  const origin='http://localhost:'+port
  const url=new URL('/?lab=1&paused=1&layer=tets&activation=1&levels=1',origin)
  if(process.env.PPO)url.searchParams.set('ppo',process.env.PPO)
  url.hash=secret
  let tab,visible=false,pending
  const queue=[]
  let preview
  const at=process.argv.indexOf('--guard-gain')
  const feet=at>=0||process.argv.includes('--feet'),centred=at>=0||process.argv.includes('--centred')
  if(centred&&!feet)throw Error('Use --centred with --feet')
  if(feet&&!process.env.RECIPE)throw Error('Specify the base stance RECIPE for --feet')
  if(process.env.RECIPE){
    const {labRecipe}=await import('./ana-feedback-lab.mjs')
    preview=labRecipe(process.env.RECIPE,root,at>=0||process.argv.includes('--arm'),at>=0||process.argv.includes('--neck'))
    preview.edits=[preview.input]
    if(feet){
      const {hipEdits}=await import('./ana-foot-pressure.mjs')
      const gain=at>=0?Number(process.argv[at+1]):undefined
      preview.edits.push(...hipEdits(preview.actor,centred,gain))
    }
    url.searchParams.set('ppo',preview.round)
  }
  let folder,frameNumber=0
  const io=createInterface({input:process.stdin})
  io.on('line',line=>{
    try{
      if(line==='status')console.error({connected:!!tab,visible,pending,queued:queue.length})
      else if(line==='clear')queue.length=0
      else if(queue.length>=64)throw Error('Command queue full')
      else if(line==='frame')queue.push({name:'frame'})
      else queue.push(command(line))
    }catch(e){console.error(e.message)}
  })
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Frame-Options','DENY')
    res.setHeader('Referrer-Policy','no-referrer')
    const reject=()=>{res.writeHead(403);res.end()}
    if(req.headers.host!==url.host)return reject()
    try{
      if(req.method==='GET'){
        const path=req.url.split('?')[0]
        if(path==='/'){
          const html=readFileSync(new URL(build?'holosuite.html':'index.html',root),'utf8')
          const bridge='<script type="module">('+connect.toString()+')()</script>'
          res.setHeader('Content-Type','text/html')
          return res.end(html.replace('</body>',()=>bridge+'</body>'))
        }
        if(!/^\/(assets|weights)\/[a-zA-Z0-9._-]+\.[a-z0-9]+$/.test(path))return reject()
        const ext=path.split('.').pop()
        const types={json:'application/json',wasm:'application/wasm',js:'text/javascript',css:'text/css',
          png:'image/png',svg:'image/svg+xml',jpg:'image/jpeg',webp:'image/webp'}
        const body=readFileSync(new URL(path.slice(1),root))
        res.setHeader('Content-Type',types[ext]||'application/octet-stream')
        return res.end(body)
      }
      if(req.method!=='POST'||req.headers.origin!==origin||
        req.headers['x-lab']!==secret)return reject()
      if(req.url==='/frame'){
        if(!tab||req.headers['x-tab']!==tab||pending?.name!=='frame'||pending.saved)return reject()
        pending.saved=true
        const parts=[]
        let size=0
        for await(const part of req){
          size+=part.length
          if(size>8*1024*1024)return reject()
          parts.push(part)
        }
        const bytes=Buffer.concat(parts)
        if(bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')return reject()
        folder??=mkdtempSync(join(tmpdir(),'holosuite-'))
        const file=join(folder,'stage-'+(++frameNumber)+'.png')
        writeFileSync(file,bytes,{flag:'wx'})
        return res.end(JSON.stringify({file}))
      }
      if(req.url!=='/session')return reject()
      let raw=''
      for await(const part of req){
        raw+=part
        if(raw.length>512000)return reject()
      }
      const msg=JSON.parse(raw)
      if(msg.type==='adapter'){
        if(tab){queue.length=0;pending=null}
        tab=msg.tab
      }
      if(!tab||msg.tab!==tab)return reject()
      if(msg.type==='ready'&&preview)queue.unshift({name:'balance',args:{}})
      if(msg.type==='next'){
        visible=msg.visible
        if(!pending&&visible&&queue.length){
          pending=queue.shift()
          return res.end(JSON.stringify(pending))
        }
      }else{
        if(msg.type==='result'){
          if(preview&&pending?.name==='balance'){
            if(!msg.ok||msg.data?.ppo!==preview.round){
              queue.length=0
              console.error('Wrong catalogue round. Skipped the lab recipe.')
            }else{
              queue.unshift(...preview.edits.map(args=>({name:'edit',args})),
                {name:'trial',args:{action:'restart',limp:false,strengthPercent:100,cues:{}}})
            }
            preview=null
          }
          pending=null
          if(!msg.ok)queue.length=0
        }
        console.log(JSON.stringify(msg))
      }
      res.end('{}')
    }catch{reject()}
  })
  io.on('close',()=>server.close())
  server.listen(port,'127.0.0.1',()=>{
    if(process.argv.includes('--chromeos'))
      execFileSync('/opt/google/cros-containers/bin/garcon',['--client','--url',url.href])
    else console.error('Open this private session URL in one tab:',url.href)
  })
}
