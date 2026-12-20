// CHROMIUM=/usr/bin/chromium node scripts/phase-smoke.mjs [--public]
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const dir=new URL('../docs/studies/05-figures/',import.meta.url)
const server=process.argv.includes('--public') ? null : await createServer({
  configFile:false, root:fileURLToPath(new URL('../',import.meta.url)),
  optimizeDeps:{noDiscovery:true}, server:{host:'127.0.0.1',port:0,hmr:false,watch:null}
})
let browser
try {
  await server?.listen()
  const site=server?.resolvedUrls.local[0] || 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/'
  browser=await chromium.launch({executablePath:process.env.CHROMIUM,
    args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({acceptDownloads:true,hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(90000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const clips=JSON.parse(await readFile(new URL('phase.json',dir),'utf8'))
  const {phaseArt,distance,support}=await import(new URL('phase-art.js',dir))
  const route=site+'docs/studies/05-figures/phase.html'
  const ready=()=>page.locator('#panel svg').waitFor()
  const frame=async()=>Number(await page.inputValue('#scrub'))
  const checkWidth=async()=>assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  const download=async locator=>{
    const [file]=await Promise.all([page.waitForEvent('download'),locator.click()])
    return {name:file.suggestedFilename(),bytes:await readFile(await file.path())}
  }
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:844})
    await page.goto(route+'?walker=41&frame=282&view=side')
    await ready()
    assert.equal(await page.inputValue('#walker'),'41')
    assert.equal(await page.inputValue('#view'),'side')
    assert.equal(await frame(),282)
    assert.equal(await page.locator('td').nth(5).textContent(),'168.4 mm')
    await checkWidth()
    if(process.env.PROOF)await page.screenshot({path:process.env.PROOF+'-'+width+'.jpg',fullPage:true})
    await page.click('#start')
    assert.equal(await frame(),179)
    await page.click('#mark')
    assert.equal(await frame(),240)
    await page.click('#next')
    assert.equal(await frame(),241)
    await page.click('#prev')
    await page.locator('#scrub').press('ArrowLeft')
    assert.equal(await frame(),239)
    assert.equal(new URL(page.url()).searchParams.get('frame'),'239')
    await page.click('#play')
    await page.waitForFunction(()=>+document.querySelector('#scrub').value>241)
    await page.click('#play')
    assert.equal(await page.locator('#play').textContent(),'Play ¼×')
    assert.equal(+new URL(page.url()).searchParams.get('frame'),await frame())
    console.log('Deep link, controls and playback at',width)
  }
  for(const c of clips){
    await page.selectOption('#walker',String(c.seed))
    for(const i of [0,1]){
      await page.click(i?'#peakB':'#peakA')
      assert.equal(await frame(),c.peak[i])
      const rows=await page.locator('td').allTextContents()
      for(const [j,t] of c.tapes.entries()){
        const s=t[c.peak[i]-c.first]
        assert.equal(rows[j],support(t[0]))
        assert.equal(rows[j+2],support(s))
        assert.equal(rows[j+4],distance(s))
        assert.equal(rows[j+6],distance(t[c.peak[j]-c.first]))
        assert.equal(rows[j+8],String(c.peak[j]))
        assert.equal(rows[j+10],c.contact[j].side==='L'?'Left':'Right')
        assert.equal(rows[j+12],c.contact[j].ageMs+' ms')
      }
    }
    for(const view of ['oblique','side','plan']){
      await page.selectOption('#view',view)
      const f=await frame()
      const {bytes,name}=await download(page.locator('#save'))
      assert.equal(name,['Lucid-Goose',c.seed,f,view].join('-')+'.svg')
      assert.ok(bytes.equals(Buffer.from(phaseArt(c,f,view))))
      const valid=await page.evaluate(svg=>{
        const doc=new DOMParser().parseFromString(svg,'image/svg+xml')
        return !doc.querySelector('parsererror')&&doc.documentElement.localName==='svg'&&doc.querySelectorAll('ellipse').length>20
      },bytes.toString())
      assert.ok(valid)
    }
    console.log('Both peaks and 3 standalone SVG files matched',c.seed)
  }
  for(const file of ['phase.json','entry.mp4']){
    const {bytes}=await download(page.locator('a[href="'+file+'"]'))
    assert.ok(bytes.equals(await readFile(new URL(file,dir))))
    console.log('Exact download',file,bytes.length)
  }
  await page.goto(route+'?walker=099&frame=-1&view=foo')
  await ready()
  assert.equal(await frame(),425)
  assert.equal(await page.inputValue('#view'),'oblique')
  await page.click('#render')
  await page.getByRole('button',{name:'Cancel'}).click()
  assert.match(await page.locator('#status').textContent(),/locally/)
  for(const [seed,view] of [[99,'oblique'],[41,'side']]){
    await page.selectOption('#walker',String(seed))
    await page.selectOption('#view',view)
    assert.ok(await page.locator('#loop').isHidden())
    await page.click('#render')
    const {name,bytes}=await download(page.locator('#loop'))
    assert.equal(name,'Lucid-Goose-'+seed+'-'+view+'.webp')
    if(process.env.PROOF)await writeFile(process.env.PROOF+'-'+seed+'.webp',bytes)
    const c=clips.find(c=>c.seed===seed), count=c.tapes[0].length
    const result=await page.evaluate(async indices=>{
      const file=await (await fetch(document.querySelector('#loop').href)).arrayBuffer()
      const decoder=new ImageDecoder({data:file,type:'image/webp'})
      await decoder.tracks.ready
      const track=decoder.tracks.selectedTrack
      const frames=[]
      for(const frameIndex of indices){
        const {image}=await decoder.decode({frameIndex})
        frames.push([image.displayWidth,image.displayHeight,image.timestamp/1000])
        image.close()
      }
      const summary=[track.frameCount,track.animated,frames]
      decoder.close()
      return summary
    },[0,c.peak[0]-c.first,c.peak[1]-c.first,count-1])
    assert.deepEqual(result,[count,true,[0,c.peak[0]-c.first,c.peak[1]-c.first,count-1]
      .map(i=>[900,726,Math.round(4000*i/c.hz)])])
    console.log(name,bytes.length,'bytes, decoded',result)
  }
  await page.goto(site+'docs/studies/picture-house/?film=entry')
  await page.locator('#screen').click()
  await page.click('#study')
  const replay=page.frameLocator('#project > iframe')
  await replay.locator('a[href="phase.html"]').click()
  await replay.locator('#panel svg').waitFor()
  await replay.locator('#walker').selectOption('75')
  await replay.locator('#view').selectOption('plan')
  await replay.locator('#peakB').click()
  const link=new URL(await page.locator('#source').getAttribute('href'),page.url())
  assert.equal(link.pathname,new URL(route).pathname)
  assert.deepEqual(Object.fromEntries(link.searchParams),{walker:'75',view:'plan',frame:'341'})
  console.log('Picture House shares the new plate with its selected walker, frame and view.')
  assert.deepEqual(errors,[])
} finally {
  await browser?.close()
  await server?.close()
}
