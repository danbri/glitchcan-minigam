// From lucidleangoose with CHROMIUM set. --proof writes three sample frames.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'

const root=resolve('docs/studies/05-figures')
const bundle=await build({stdin:{contents:"import {plate} from './scripts/carriers/calf-plate.mjs'; window.plate=plate()",resolveDir:process.cwd()},bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  await page.route('**/*',r=>{
    const {origin,pathname}=new URL(r.request().url())
    if(origin!=='https://calf.test')return r.abort()
    if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'})
    if(['/walk/cast.json','/walk/V.bin'].includes(pathname))return r.fulfill({path:root+pathname})
    return r.abort()
  })
  await page.goto('https://calf.test/')
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  const [first,last]=await page.evaluate(async()=>{const p=await window.plate;return [p.first,p.last]})
  assert.deepEqual([first,last],[46,285])
  const image=async i=>Buffer.from(await page.evaluate(async n=>(await window.plate).draw(n),i),'base64')
  if(process.argv.includes('--proof')){
    for(const n of [59,102,254])writeFileSync('/tmp/calf-'+n+'.jpg',await image(n))
  }else{
    const encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-',
      '-c:v','libx264','-threads','4','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',
      '-metadata','title=Lucid Goose · The calf under load',root+'/calf.mp4'],{stdio:['pipe','inherit','inherit']})
    const done=once(encoder,'close')
    try{
      for(let i=first;i<=last;i++){
        const jpeg=await image(i)
        const repeat=i===59||i===102?49:1
        for(let j=0;j<repeat;j++)if(!encoder.stdin.write(jpeg))await once(encoder.stdin,'drain')
        if(i%48===0)console.log(i)
      }
    }finally{
      encoder.stdin.end()
    }
    assert.equal((await done)[0],0)
  }
}finally{await browser.close()}
