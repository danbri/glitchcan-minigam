// Run after npm run build. Test the production athlete at different display rates.
import { preview } from 'vite'
import { chromium } from 'playwright'
import { readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const chunk = readdirSync('dist/assets').find(x => /^push-.*\.js$/.test(x))
assert.ok(chunk)
const server = await preview({preview:{host:'127.0.0.1'}})
let browser
try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM || undefined})
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0])
  const results = await page.evaluate(async entry => {
    const {push} = await import('/assets/'+entry)
    const results=[]
    for (const hz of [24,60,97]) {
      const body=await push({len:1},{walk:true,drill:'run'})
      for (let i=0;i<15*hz;i++) body.advance(1/hz)
      const x=body.links[0]
      const run=body.says
      const select=body.settings.find(v=>v.id==='drill')
      select.set('fall')
      for (let i=0;i<4*hz;i++) body.advance(1/hz)
      const fall=body.says
      select.set('box')
      for (let i=0;i<5*hz;i++) body.advance(1/hz)
      results.push({hz,x,run,fall,box:body.says})
      body.close()
    }
    return results
  },chunk)
  console.table(results)
  for (const row of results) {
    assert.ok(row.x>0.8 && Math.abs(row.x-results[0].x)<0.005)
    assert.match(row.run,/Standing/)
    assert.match(row.fall,/head [1-9]/)
    assert.equal(row.fall,results[0].fall)
    assert.match(row.box,/Shadowboxing/)
  }
} finally {
  await browser?.close()
  await server.close()
}
