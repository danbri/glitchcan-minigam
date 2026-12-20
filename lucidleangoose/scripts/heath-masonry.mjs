// Street scenery. Each vertex holds position, normal, sRGB, material and sign UV.
const materials = { matte:0, glass:1, metal:2, glow:3, paving:4, gull:-5, threshold:-6, sale0:-3, sale1:-4, up:-2, down:-1 }
const unit = (x,y,z) => {
  const length = Math.hypot(x,y,z)
  return length && [x/length,y/length,z/length]
}

export function streets(fn) {
  const signs = [], palette = new Map()
  let data = new Float32Array(12*4096), count = 0
  function rgb(color) {
    if (!palette.has(color)) {
      const n = parseInt(color.slice(1),16)
      palette.set(color,[(n>>16)/255,((n>>8)&255)/255,(n&255)/255])
    }
    return palette.get(color)
  }
  function vertex(p,n,c,m,u=0,v=0) {
    if (count===data.length) {
      const larger = new Float32Array(data.length*2)
      larger.set(data)
      data = larger
    }
    data[count++] = p[0]
    data[count++] = p[1]
    data[count++] = p[2]
    data[count++] = n[0]
    data[count++] = n[1]
    data[count++] = n[2]
    data[count++] = c[0]
    data[count++] = c[1]
    data[count++] = c[2]
    data[count++] = m
    data[count++] = u
    data[count++] = v
  }

  function tri(a,b,c,color,material='matte') {
    const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2]
    const i=c[0]-a[0], j=c[1]-a[1], k=c[2]-a[2]
    const n = unit(y*k-z*j,z*i-x*k,x*j-y*i)
    if (!n) return
    const tint = rgb(color), m = materials[material]
    vertex(a,n,tint,m)
    vertex(b,n,tint,m)
    vertex(c,n,tint,m)
  }

  function box([x,y,z],[w,h,d],color,yaw=0,material='matte') {
    const s=Math.sin(yaw), c=Math.cos(yaw)
    const corner = (a,b,i) => [x+(c*w*a+s*d*i)/2,y+h*b/2,z+(c*d*i-s*w*a)/2]
    const p = [
      corner(-1,-1,1),corner(1,-1,1),corner(1,1,1),corner(-1,1,1),
      corner(-1,-1,-1),corner(1,-1,-1),corner(1,1,-1),corner(-1,1,-1)
    ]
    function face(a,b,c,d) {
      tri(p[a],p[b],p[c],color,material)
      tri(p[a],p[c],p[d],color,material)
    }
    face(0,1,2,3)
    face(5,4,7,6)
    face(1,5,6,2)
    face(4,0,3,7)
    face(3,2,6,7)
    face(4,5,1,0)
  }

  // A seam joins the sharp caps and the smooth barrel.
  function cylinder([x,y,z],r,h,color,sides=12,material='matte') {
    const tint = rgb(color), m = materials[material]
    const top = [x,y+h/2,z], base = [x,y-h/2,z]
    const rim = i => {
      const a = i*Math.PI*2/sides, s = Math.sin(a), c = Math.cos(a)
      return {n:[s,0,c], low:[x+r*s,base[1],z+r*c], high:[x+r*s,top[1],z+r*c]}
    }
    let a=rim(0)
    for(let i=1;i<=sides;i++) {
      const b=rim(i%sides)
      tri(base,b.low,a.low,color,material)
      tri(top,a.high,b.high,color,material)
      vertex(a.low,a.n,tint,m)
      vertex(b.low,b.n,tint,m)
      vertex(b.high,b.n,tint,m)
      vertex(a.low,a.n,tint,m)
      vertex(b.high,b.n,tint,m)
      vertex(a.high,a.n,tint,m)
      a=b
    }
  }

  function oval([x,y,z],[rx,ry,rz],color,material='matte') {
    const tint = rgb(color), m = materials[material]
    const columns=10, rows=5
    function ring(j) {
      const lat = Math.PI*(j/rows-.5), y0 = Math.sin(lat)
      const r = j===0 || j===rows ? 0 : Math.cos(lat)
      return Array.from({length:columns},(_,i)=>{
        const a = i*2*Math.PI/columns, x0 = r*Math.sin(a), z0 = r*Math.cos(a)
        return { p:[x+rx*x0,y+ry*y0,z+rz*z0], n:unit(x0/rx,y0/ry,z0/rz) }
      })
    }
    const emit = v => vertex(v.p,v.n,tint,m)
    let low = ring(0)
    for(let j=1;j<=rows;j++) {
      const high = ring(j)
      for(let i=0;i<columns;i++) {
        const k=(i+1)%columns
        if(j>1) { emit(low[i]); emit(low[k]); emit(high[k]) }
        if(j<rows) { emit(low[i]); emit(high[k]); emit(high[i]) }
      }
      low=high
    }
  }

  function sign([x,y,z],width,height,text,color,background,yaw=0) {
    const s=Math.sin(yaw), c=Math.cos(yaw), n=[s,0,c]
    const m = 5+signs.length
    signs.push({text,color,background,width,height})
    const corner = (u,v) => {
      const d=(u-.5)*width
      vertex([x+c*d,y+(.5-v)*height,z-s*d],n,[1,1,1],m,u,v)
    }
    corner(0,1)
    corner(1,1)
    corner(1,0)
    corner(0,1)
    corner(1,0)
    corner(0,0)
  }
  fn({tri,box,cylinder,oval,sign})
  return {vertices:data.slice(0,count),signs}
}
