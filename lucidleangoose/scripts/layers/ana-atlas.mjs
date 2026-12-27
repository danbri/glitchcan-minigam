// Neutral frontal projections of the shared SDFs. Run from lucidleangoose with ImageMagick.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'

const W = 760, H = 1800
function layer(name, fields) {
  const depth = new Float32Array(W*H).fill(-999), paint = new Array(W*H)
  // Cast along -x. Interpolate each brick in y,z, then solve its linear zero crossing.
  function brick(data, off, [x,y,z], h, pair, colour) {
    const step = h*1000
    for (let v = Math.round(y*1000); v < Math.round(y*1000)+8*step; v++) {
      const a = (v-Math.round(y*1000))/step, j = Math.floor(a), f = a-j
      for (let u = Math.round(z*1000); u < Math.round(z*1000)+8*step; u++) {
        const b = (u-Math.round(z*1000))/step, k = Math.floor(b), g = b-k
        let last
        for (let i = 8; i >= 0; i--) {
          const q = off+i+9*j+81*k
          const d = (1-g)*((1-f)*data[q]+f*data[q+9])+g*((1-f)*data[q+81]+f*data[q+90])
          if (last >= 0 && d <= 0 && last !== d) {
            const t = 1000*x + step*(i-d/(last-d))
            for (let side = 1; side >= (pair ? -1 : 1); side-=2) {
              const idx = (1770-v)*W+W/2+side*u
              if (t > depth[idx]) { depth[idx] = t; paint[idx] = colour }
            }
            break
          }
          last = d
        }
      }
    }
  }
  for (const field of fields) {
    const raw = gunzipSync(readFileSync('public/characters/ana-'+field+'.bin'))
    const size = raw.readUInt32LE(4), meta = JSON.parse(raw.subarray(8,8+size))
    function get(key) {
      const [offset,n,type] = meta.arrays[key]
      return new globalThis[type](raw.buffer,raw.byteOffset+8+size+offset,n)
    }
    meta.bodies.forEach((body,i) => {
      const blocks = get('bricks'+i), [w,h] = body.size
      get('map'+i).forEach((id,m) => {
        if (id<2) return
        const origin = [m%w,Math.floor(m/w)%h,Math.floor(m/w/h)].map((p,k)=>body.lo[k]+p*8*body.h)
        brick(blocks,(id-2)*729,origin,body.h,body.pair,[247,226,189])
      })
    })
    if (!meta.muscles) continue
    const blocks = get('bricks'), corners = get('corner'), cells = get('cell')
    const organ = {brain:[251,183,143],lungs:[251,136,125],heart:[230,53,63],liver:[175,72,76],stomach:[246,164,110],smallbowel:[222,129,88],largebowel:[254,186,132]}
    for (const group of meta.muscles.groups) {
      const colour = meta.muscles.single ? organ[group.name] || [202,96,79] :
        group.kind === 'muscle' ? [235,81,67] : [245,206,164]
      for (let q=group.first;q<group.first+group.count;q++) {
        const c = 3*cells[8*q]
        brick(blocks,q*729,corners.subarray(c,c+3),meta.muscles.h,!meta.muscles.single,colour)
      }
    }
  }
  const pixels = Buffer.alloc(W*H*4)
  depth.forEach((d,i) => {
    if (!paint[i]) return
    const delta = j => Math.max(-6,Math.min(6,depth[i+j]-d))
    const x = (delta(-2)-delta(2))/4, y = (delta(2*W)-delta(-2*W))/4
    const len = Math.hypot(x,y,1)
    let shade = 0
    for (const r of [4,12,30]) for (const dir of [1,-1,W,-W,W+1,W-1,-W+1,-W-1]) {
      shade += Math.min(1,Math.max(0,(depth[i+r*dir]-d)/r-0.2)) || 0
    }
    const diffuse = Math.max(0,(0.65-0.49*x+0.58*y)/len)
    const light = (0.46+0.74*diffuse)*(1-shade/27)
    const gloss = 56*Math.max(0,(0.92-0.26*x+0.30*y)/len)**24
    paint[i].forEach((c,k) => {
      pixels[4*i+k] = Math.min(255,c*light+gloss+[8,32,52][k]*(1-1/len))
    })
    pixels[4*i+3] = 255
  })
  const temp = 'public/atlas/'+name+'.rgba'
  writeFileSync(temp,pixels)
  execFileSync('convert',['-size',W+'x'+H,'-depth','8',temp,'-quality','93','public/atlas/'+name+'.webp'],{env:{...process.env,MAGICK_THREAD_LIMIT:'1'}})
  unlinkSync(temp)
}
layer('frame',['body-bones','head-bones'])
layer('organs',['organs'])
layer('muscles',['body-muscles'])
