import * as T from 'three'

// Distribute short tapered locks by surface area. All roots, tips and
// strands stay in the bone frame. Build once and share the skin draw.
export function growFur(g,count,seed=526){
  const {position:p,mask:m,direction:n}=g.attributes,indices=g.index.array
  const vertexCount=p.count+3*count
  if(vertexCount>65535)throw RangeError('Too many face vertices')
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pos=new Float32Array(3*vertexCount),mask=new Uint8Array(4*vertexCount)
  const dir=new Int8Array(4*vertexCount),index=new Uint16Array(indices.length+3*count)
  pos.set(p.array)
  mask.set(m.array)
  dir.set(n.array)
  index.set(indices)
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const root=new T.Vector3(),normal=new T.Vector3(),comb=new T.Vector3(),width=new T.Vector3()
  const weight=new Float64Array(indices.length/3)
  let total=0
  for(let i=0;i<weight.length;i++){
    const j=3*i,x=indices[j],y=indices[j+1],z=indices[j+2]
    a.fromBufferAttribute(p,x)
    b.fromBufferAttribute(p,y).sub(a)
    c.fromBufferAttribute(p,z).sub(a)
    total+=b.cross(c).length()*Math.min(m.getX(x),m.getX(y),m.getX(z))**2
    weight[i]=total
  }
  if(!total)return
  const interpolate=(v,attr,i,j,k,u,w)=>v.fromBufferAttribute(attr,i).multiplyScalar(1-u-w)
    .addScaledVector(a.fromBufferAttribute(attr,j),u).addScaledVector(b.fromBufferAttribute(attr,k),w)
  let t=0
  for(let h=0;h<count;h++){
    const pick=total*(h+random())/count
    while(t<weight.length-1&&weight[t]<=pick)t++
    const i=indices[t*3],j=indices[t*3+1],k=indices[t*3+2]
    let u=random(),w=random()
    if(u+w>1){u=1-u;w=1-w}
    interpolate(root,p,i,j,k,u,w)
    interpolate(normal,n,i,j,k,u,w).normalize()
    const length=.008+.021*random()**2
    comb.set(1.8*root.x+.14*(random()-.5),Math.tanh(19*(root.y-.063)),-.65)
    comb.addScaledVector(normal,-normal.dot(comb)).normalize()
    width.crossVectors(normal,comb).multiplyScalar(.0006+.00145*random())
    const v=p.count+3*h
    root.addScaledVector(normal,-.00065)
    a.copy(root).sub(width).toArray(pos,3*v)
    a.copy(root).add(width).toArray(pos,3*v+3)
    root.addScaledVector(comb,length).addScaledVector(normal,length*(.22+.33*random())).toArray(pos,3*v+6)
    for(let d=0;d<3;d++){
      index[indices.length+3*h+d]=v+d
      const start=(v+d)*4
      dir[start]=Math.round(127*normal.x)
      dir[start+1]=Math.round(127*normal.y)
      dir[start+2]=Math.round(127*normal.z)
      dir[start+3]=d===2?127:1
      mask[start]=255
      mask[start+2]=m.array[4*i+2]
      mask[start+3]=Math.round(255*((1-u-w)*m.getW(i)+u*m.getW(j)+w*m.getW(k)))
    }
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('direction',new T.BufferAttribute(dir,4,true))
  g.setAttribute('mask',new T.BufferAttribute(mask,4,true))
  g.setIndex(new T.BufferAttribute(index,1))
}
