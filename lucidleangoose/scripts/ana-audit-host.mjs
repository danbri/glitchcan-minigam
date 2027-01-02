// A finite localhost recording plan. No browser control, training or policy writes.
import {writeFileSync,appendFileSync,mkdirSync,renameSync} from 'node:fs'
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {digest} from './ana-hardware-host.mjs'

export function serveAudit({dir,port,actors,plan,capture,files,runner,version,probe,sizeAt,hours=1,reduceBlock,onAdapter,nextPlan}){
  if(!/^\d{4,5}$/.test(port)||!(hours>0&&hours<=10))throw Error('Invalid port or time limit')
  const token=randomBytes(24).toString('hex'),origin='http://localhost:'+port
  mkdirSync(dir)
  const html='<!doctype html><meta charset="utf-8"><title>Ana · balance study</title>'+
    '<style>body{background:#101d25;color:#ddd;font:18px system-ui;margin:10vw}progress{display:block;width:75%;margin:1em 0}</style>'+
    '<h2>Ana · hardware study</h2>Fixed weights · Measuring balance and foot placement'+
    '<progress></progress><output>Connecting to WebGPU…</output><script type="module">'+runner+'\n('+capture.toString()+')('+JSON.stringify(token)+')</script>'
  let n=0,b=0,adapter
  const server=createServer(async(req,res)=>{
    const reject=()=>{res.writeHead(403);res.end()}
    const path=req.url
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Frame-Options','DENY')
    if(req.headers.host!=='localhost:'+port)return reject()
    if(req.method==='GET'){
      if(path==='/'){res.setHeader('Content-Type','text/html');return res.end(html)}
      if(!files.has(path))return reject()
      res.setHeader('Content-Type',path.endsWith('.wasm')?'application/wasm':path.endsWith('.json')?'application/json':'text/javascript')
      return res.end(files.get(path))
    }
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-study']!==token)return reject()
    if(path==='/plan'&&!adapter)return res.end(JSON.stringify({...plan,actors}))
    if(path==='/next'&&nextPlan&&adapter&&b===0&&n>0)return res.end(JSON.stringify(nextPlan()))
    const pieces=[]
    let size=0
    for await(const buf of req){
      size+=buf.length
      if(size>4*sizeAt(n))return reject()
      pieces.push(buf)
    }
    const bytes=Buffer.concat(pieces)
    if(path==='/error'){console.error(bytes.toString().slice(0,500));res.end();process.exitCode=1;server.close();return}
    if(path==='/adapter'&&!adapter){
      adapter=bytes.toString()
      onAdapter?.()
      console.log(adapter)
      writeFileSync(join(dir,'plan.json'),JSON.stringify({...plan,version,probe,adapter,actors:actors.map(a=>digest(JSON.stringify(a)))}))
      return res.end()
    }
    const blocks=plan.batches[n].blocks??plan.blocks
    if(!adapter||path!=='/block/'+n+'/'+b||size!==4*sizeAt(n))return reject()
    const dest=join(dir,n+(reduceBlock?'.json':'.bin'))
    if(reduceBlock){
      try{
        const result=reduceBlock(n,b,bytes)
        if(b===blocks-1)writeFileSync(dest+'.part',JSON.stringify(result))
      }catch(error){
        console.error(error)
        reject()
        process.exitCode=1
        server.close()
        return
      }
    }else appendFileSync(dest+'.part',bytes)
    b++
    if(b===blocks){
      renameSync(dest+'.part',dest)
      console.log(new Date().toISOString(),'finished',n)
      n++
      b=0
    }
    if(nextPlan&&b===0)res.setHeader('X-More',n<plan.batches.length?'1':'0')
    res.end()
    if(n===plan.batches.length)server.close()
  })
  server.listen(+port,'127.0.0.1',()=>console.log(origin))
  setTimeout(()=>server.close(),hours*3600000).unref()
}
