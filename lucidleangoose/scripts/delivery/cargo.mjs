// The field, the low-detail support hull and the live view share one
// description in metres. Bake the bevels once, then move a single mesh.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { testWeightField } from '../../src/worlds/test-weight.js'
import { delivery as cfg } from '../../src/worlds/crumb-delivery.js'
import { library } from '../../src/engine/materials.js'
import { compileMaterials } from '../../src/engine/material-ir.js'

const {cell,scour,abrasion}=library.functions
const wear=compileMaterials({functions:{cell,scour,abrasion}},'glsl')
const vertexShader=`
attribute vec4 paint;
varying vec3 local,N,P;
varying vec4 coat;
void main(){
  local=position;
  coat=paint;
  N=mat3(modelMatrix)*normal;
  P=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`

const fragmentShader=`
varying vec3 local,N,P;
varying vec4 coat;
${wear}
float printLine(float d,float w,float fw){
  return 1.-smoothstep(w-fw*.5,w+fw*.5,abs(d));
}
void main(){
  vec3 n=normalize(N),v=normalize(cameraPosition-P);
  vec3 key=normalize(vec3(.68,.81,.37)), back=normalize(vec3(-.82,.31,-.54));
  float fw=max(length(dFdx(local)),length(dFdy(local)));
  vec3 p=local, base=coat.rgb;
  float metal=step(.45,coat.r)*(1.-step(.91,coat.r));
  float cap=step(.5,coat.w)*step(coat.w,1.5);
  float caseSkin=1.-step(.5,coat.w);
  if(caseSkin>.5){
    float end=step(.111,abs(p.x));
    vec2 uv=vec2(mix(p.x,p.z,end),p.y);
    // Enamel joint, paired direction arrows, a fine data strip on the end.
    float joint=printLine(p.y-.041,.0018,fw);
    base*=1.-.69*joint;
    if(abs(p.y)<.04 && (abs(p.z)>.072||end>.5)){
      float column=abs(uv.x);
      float stripe=printLine(column,.046,fw)*(1.-smoothstep(.029,.031,abs(uv.y)));
      base=mix(base,vec3(.96,.81,.47),stripe);
      vec2 st=vec2(column-.018,uv.y-.003);
      float mark=max(printLine(st.x,.0034,fw)*step(-.013,st.y)*step(st.y,.013),
                     printLine(st.y+abs(st.x)-.014,.004,fw)*step(abs(st.x),.011));
      float barcode=step(.37,fract(floor(uv.x*800.)*.73))*step(abs(uv.x),.03)
                   *printLine(uv.y+.021,.003,fw);
      base=mix(base,vec3(.023,.018,.02),stripe*max(mark,barcode));
    }
  }
  if(cap>.5 && p.y<-.078){
    float rib=printLine(fract(p.x*65.)-.5,.24,min(.7,fw*65.));
    base*=.54+.62*rib;
  }
  vec2 wear=m_abrasion(local,fw);
  base=mix(base,vec3(.34,.54,.61),caseSkin*clamp(3.7*wear.y,0.,.94));
  float sky=n.y*.5+.5;
  vec3 ambient=mix(vec3(.22,.17,.23),vec3(.46,.56,.95),sky);
  vec3 c=base*(ambient+max(0.,dot(n,key))*vec3(1.24,1.04,.72));
  vec3 ref=reflect(-v,n);
  float sheen=pow(1.-max(0.,dot(v,n)),3.);
  vec3 nearSky=mix(vec3(.08,.14,.22),vec3(.79,.27,.17),smoothstep(-.4,.02,ref.y));
  nearSky=mix(nearSky,vec3(.065,.12,.28),smoothstep(.02,.56,ref.y));
  c+=nearSky*(.07+.58*metal+sheen*.43);
  float glint=pow(max(0.,dot(ref,key)),mix(34.,99.,metal));
  c+=vec3(1.,.85,.62)*glint*(.19+.32*caseSkin+metal);
  c+=vec3(.09,.64,.85)*max(0.,dot(n,back))*(.09+.88*sheen);
  c+=wear.x*(.26+sky)*vec3(.54,.74,.87);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

export function cargo(stage){
  const position=[],normal=[],paint=[]
  for(const [index,part] of testWeightField(cfg.handle).root.children.entries()){
    const {params,transform,material}=part
    const g=new RoundedBoxGeometry(...params.size.map(x=>x*2),2,params.round)
    g.translate(...transform.translate)
    position.push(...g.attributes.position.array)
    normal.push(...g.attributes.normal.array)
    for(let i=0;i<g.attributes.position.count;i++)paint.push(...material.color,index)
    g.dispose()
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('paint',new T.Float32BufferAttribute(paint,4))
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({vertexShader,fragmentShader}))
  mesh.name='2.5 kg'
  stage.add(mesh)
  return mesh
}
