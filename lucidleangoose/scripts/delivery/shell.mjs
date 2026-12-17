import * as T from 'three'
import { growFur } from './fur.mjs'

export function shellIds(doc){
  const bound=new Set(doc.physics.channels.shapes.filter(s=>s.kind==='head'||s.id==='cheekL'||s.id==='cheekR').map(s=>s.id))
  const ids=new Set()
  for(const group of [doc.defs.Skull,doc.defs.Muzzle])
    for(const {id} of group.children)if(bound.has(id))ids.add(id)
  return ids
}

// The soft pads have settled under gravity in the reference channels.
// Measure from that pose instead of the unloaded attachment.
export function cheekRest(doc,id){
  const q=new T.Quaternion().setFromEuler(new T.Euler(...doc.channels.skull_q.map(a=>a*Math.PI/180),'YXZ'))
  const anchor=doc.physics.channels.shapes.find(s=>s.id==='skull')
  return new T.Vector3().fromArray(doc.channels[id+'_c'])
    .sub(new T.Vector3().fromArray(doc.channels.skull_c))
    .applyQuaternion(q.invert()).add(new T.Vector3().fromArray(anchor.p))
}

export function cheekDelta(target,frame,point,rest){
  const {origin:o,x,y,z}=frame
  const a=point.x-o[0],b=point.y-o[1],c=point.z-o[2]
  return target.set(x[0]*a+x[1]*b+x[2]*c,y[0]*a+y[1]*b+y[2]*c,z[0]*a+z[1]*b+z[2]*c).sub(rest)
}

// A little-endian triangle list. Header, float positions in metres,
// signed normal bytes, unsigned surface mask bytes and 16-bit indices.
// Both byte streams use four components to keep attribute alignment.
const magic=0x3146474c // LGF1
export function packShell({positions,normals,indices,tint}){
  const n=positions.length/3,m=indices.length
  if(n>65535||!n||m%3||indices.some(i=>i>=n))throw RangeError('Face topology')
  const data=new ArrayBuffer(12+n*20+m*2)
  new Uint32Array(data,0,3).set([magic,n,m])
  new Float32Array(data,12,3*n).set(positions)
  const dir=new Int8Array(data,12+12*n,n*4)
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)dir[i*4+j]=Math.round(normals[i*3+j]*127)
  new Uint8Array(data,12+16*n,n*4).set(tint)
  new Uint16Array(data,12+20*n,m).set(indices)
  return data
}

export function validShell(data){
  if(!data||data.byteLength<12)return false
  const [id,n,m]=new Uint32Array(data,0,3)
  return id===magic&&n>0&&n<=65535&&m>0&&m%3===0&&data.byteLength===12+20*n+2*m
}

export function unpackShell(data){
  if(!validShell(data))throw Error('Invalid face geometry')
  const [,n,m]=new Uint32Array(data,0,3)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(data,12,3*n),3))
  g.setAttribute('direction',new T.BufferAttribute(new Int8Array(data,12+12*n,4*n),4,true))
  g.setAttribute('mask',new T.BufferAttribute(new Uint8Array(data,12+16*n,4*n),4,true))
  g.setIndex(new T.BufferAttribute(new Uint16Array(data,12+20*n,m),1))
  return g
}

export function placeShell(matrix,{origin:o,x,y,z}){
  return matrix.set(x[0],y[0],z[0],o[0],x[1],y[1],z[1],o[1],x[2],y[2],z[2],o[2],0,0,0,1)
}

export function skull(stage,data,doc){
  const geometry=unpackShell(data)
  growFur(geometry,6100)
  const left=cheekRest(doc,'cheekL'),right=cheekRest(doc,'cheekR')
  const jaw=doc.physics.channels.shapes.find(s=>s.id==='jaw')
  const pivot=new T.Vector2(jaw.p[1]+.8*jaw.radii[1],jaw.p[2]-.8*jaw.radii[2])
  const uniforms={cheekL:{value:new T.Vector3()},cheekR:{value:new T.Vector3()},
    jawPivot:{value:pivot},hinge:{value:new T.Vector2(1,0)}}
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,
    side:T.DoubleSide,
    vertexShader:`
      attribute vec4 direction,mask;
      uniform vec3 cheekL,cheekR;
      uniform vec2 jawPivot,hinge;
      varying float tip;
      varying vec3 N,P,L;
      varying vec4 w;
      void main(){
        vec3 normalHere=direction.xyz;
        vec3 local=position+(position.x>0.?cheekL:cheekR)*mask.w;
        float jaw=(1.-smoothstep(-.15,-.104,position.y))*smoothstep(-.053,.014,position.z);
        mat2 rotation=mat2(hinge.x,hinge.y,-hinge.y,hinge.x);
        local.yz=mix(local.yz,jawPivot+rotation*(local.yz-jawPivot),jaw);
        normalHere.yz=mix(normalHere.yz,rotation*normalHere.yz,jaw);
        N=normalize(mat3(modelMatrix)*normalHere);
        tip=direction.w;
        P=(modelMatrix*vec4(local,1.)).xyz;
        L=position;
        w=mask;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      varying float tip;
      varying vec3 N,P,L;
      varying vec4 w;
      float hash(vec3 p){
        vec3 t=fract(p*vec3(.1031,.11369,.13787));
        t+=dot(t,t.yxz+19.19);
        return fract((t.x+t.y)*t.z);
      }
      void main(){
        vec3 n=normalize(N),v=normalize(cameraPosition-P);
        vec3 key=normalize(vec3(.83,.64,.48)),edge=normalize(vec3(-.9,.42,-.62));
        float sun=max(0.,dot(n,key));
        float rim=pow(1.-max(0.,dot(n,v)),3.);
        float grain=hash(floor(L*vec3(740.,560.,740.)))-.5;
        float fade=1.-smoothstep(.001,.004,length(fwidth(L)));
        vec3 comb=vec3(L.x*(1.18-.77*L.y),L.y+.36*abs(L.x),L.z+.28*L.y);
        float strands=hash(floor(comb*vec3(570.,90.,370.)))-.5;
        float fur=smoothstep(.14,.88,w.x+fade*(.29*strands+.14*grain));
        vec3 skin=mix(vec3(.035,.026,.027),vec3(.014,.01,.011),w.y);
        vec3 coat=mix(vec3(.023,.012,.009),vec3(.061,.022,.009),smoothstep(-.043,.16,L.y));
        vec3 c=mix(skin,coat,fur);
        c*=vec3(.41,.5,.81)+sun*vec3(2.86,1.9,1.2)+vec3(.55,.65,.87)*n.y;
        c+=vec3(.14,.49,.73)*max(0.,dot(n,edge))*(rim+.11)*(.24+.55*fur);
        c+=vec3(1.3,.49,.17)*rim*(sun+.05)*(.22+.55*fur);
        c+=vec3(.053,.048,.054)*pow(max(0.,dot(n,normalize(key+v))),31.)*(1.-.86*fur);
        c*=1.+fade*(grain*.34+strands*.91*fur)+.18*tip;
        vec2 eye=vec2(abs(L.x)-.062,L.y-.027);
        float fold=length(eye*vec2(.64,1.))-.02;
        float crinkle=sin(fold*856.+grain);
        c*=1.-.16*crinkle*exp(-abs(fold)*52.)*step(.129,L.z)*fade;
        vec2 nostril=vec2(abs(L.x)-.033,L.y+.022+.46*(abs(L.x)-.033));
        float cavity=length(nostril*vec2(.49,1.));
        c*=.085+.915*smoothstep(.005,.011,cavity+max(.21-L.z,0.));
        // Wrinkles follow the lower orbit and the lip in head space.
        float lip=L.y+.103+.011*smoothstep(.028,.075,abs(L.x));
        float line=abs(lip+.00055*grain)+max(.198-L.z,0.)+max(0.,abs(L.x)-.066);
        c*=1.-.52*exp(-line*380.);
        c*=w.z*w.z;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  mesh.name='Crumb · skull and muzzle'
  mesh.matrixAutoUpdate=false
  stage.add(mesh)
  return (sim,l,r)=>{
    const frame=sim.headFrame
    placeShell(mesh.matrix,frame)
    cheekDelta(uniforms.cheekL.value,frame,l,left)
    cheekDelta(uniforms.cheekR.value,frame,r,right)
    const angle=sim.jaw||0
    uniforms.hinge.value.set(Math.cos(angle),Math.sin(angle))
    mesh.matrixWorldNeedsUpdate=true
  }
}
