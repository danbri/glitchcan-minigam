// Diagnose the same stopped lift with four policies. No changes to control.
// node scripts/ape-triangle.mjs
import { pathToFileURL } from 'node:url'
import { variants } from './ape-handover.mjs'
import { stopTrial } from './ape-stop.mjs'
import { bodyFor, choices } from './ape-swing.mjs'
import { aims } from './ape-grip.mjs'
import { hull, supportMargin } from '../src/engine/characters/whole-body.js'
import { apeMass } from '../src/worlds/crumb-ape-body.js'

export function diagnose(id, sample = {top:1.3, hz:72, phase:9/16, side:1}, aim = aims.track) {
  let tick = 0, start, free, caught
  const masks = {}
  let recontact = 0, missing = 0, outside = 0, min = Infinity, max = -Infinity
  const result = stopTrial({
    ...sample, method:'short', base:bodyFor('ease'), lead:choices.ease.lead, aim, ...variants[id],
    observe({sim, wb, loaded, name, parcel}, phase) {
      const planted = sim.limbs.filter(loaded)
      const reaching = loaded(sim.limb(name))
      const carried = phase === 'loaded' && parcel.state === 'held'
      const c = wb.centreOfMass()
      if (carried) for (const k of [0,2]) c[k] += 35.5 / (apeMass + 35.5) * (parcel.position[k] - c[k])
      const others = planted.filter(l => l.name !== name)
      const margin = supportMargin(hull(others.map(l => [l.end[0], l.end[2]])), [c[0], c[2]])
      const snapshot = () => ({tick, planned:wb.state.margin, measured:others.length === 3 ? margin : null,
        forces:sim.limbs.map(l => Math.round(l.force[1])),
        target:wb.state.support.map(p=>p.slice()), pads:others.map(l=>[l.end[0], l.end[2]]),
        aim:[wb.state.com[0], wb.state.com[2]], centre:[c[0], c[2]]})
      if (wb.state.going[name]) start ??= snapshot()
      if (!reaching) free ??= snapshot()
      if (phase === 'loaded') {
        caught ??= snapshot()
        const mask = planted.map(l => l.name).join('+')
        masks[mask] = (masks[mask] ?? 0) + 1
        // Exclusive buckets. Only test the margin if exactly the three expected pads carry load.
        if (reaching) recontact++
        else if (others.length !== 3) missing++
        else {
          min = Math.min(min, margin)
          max = Math.max(max, margin)
          if (!(margin > 0)) outside++
        }
      }
      tick++
    }
  })
  if (result.trial.bad !== recontact + missing + outside) throw Error('Support tally differs from hold trial')
  return {id, start, free, caught, masks, recontact, missing, outside,
    range:min <= max ? [min,max] : null, ok:result.ok}
}

// Draw the two footprints on identical axes. Positive x is Crumb's left.
// node scripts/ape-triangle.mjs --svg > docs/studies/05-figures/triangle.svg
export function drawTriangle({start}) {
  const xy = ([x,z]) => [Math.round(138-335*x),Math.round(236-335*z)]
  const panel = (title,points,c,margin,col,x,ghost) => {
    const triangle = points.map(xy)
    const [cx,cy] = xy(c)
    const label = Math.round(Math.abs(margin)*1000)+' mm '+(margin > 0 ? 'inside' : 'outside')
    return `<g transform="translate(${x},0)">
<rect x="4" y="4" width="332" height="418" rx="10" fill="#102d36"/>
<text x="170" y="42" font-size="25">${title}</text>
<path stroke="#33515c" d="M22 236h295 M138 65v301"/>
${ghost ? '<polygon fill="none" stroke-dasharray="6 6" stroke="#8daaad" stroke-width="2" points="'+ghost.map(xy).join(' ')+'"/>' : ''}
<polygon points="${triangle.join(' ')}" stroke="${col}" stroke-width="3" fill="${col}" fill-opacity=".15"/>
${triangle.map(([u,v])=>`<circle cx="${u}" cy="${v}" r="8" fill="${col}"/>`).join('\n')}
<circle cx="${cx}" cy="${cy}" r="10" fill="#fff4d7" stroke="#081921" stroke-width="4"/>
<text x="170" y="409" font-size="23" fill="${col}">${label}</text>
</g>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 426" text-anchor="middle" font-family="system-ui,sans-serif" fill="#f7edd6">
<title>Support at the start of the left-hand reach, viewed from above</title>
<desc>The white dot is the body centre. The vertices are the right hand and both feet. All three are farther back than planned.</desc>
${panel('Planned',start.target,start.aim,start.planned,'#7af1cd',0)}
${panel('Measured',start.pads,start.centre,start.measured,'#ffc483',340,start.target)}
</svg>`
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (process.argv.includes('--svg')) console.log(drawTriangle(diagnose('both')))
  else for (const id of ['original','still','ease','both']) console.log(JSON.stringify(diagnose(id)))
}
