import * as T from 'three'
import { scenery } from '../../src/worlds/picture-house.js'
import { delivery as cfg } from '../../src/worlds/crumb-delivery.js'
import { dock } from '../picture-house/dock.mjs'
import { cargo } from './cargo.mjs'
import { trainingBall } from './ball.mjs'
import { coat } from './coat.mjs'
import { silhouette } from './silhouette.mjs'
import { portrait } from './portrait.mjs'

const amber=0xffb24c, ivory=0xfff1bd, mint=0x70ffcf, blue=0x50c9ff, ink=0x111825

// One base and one sliding head. Keep the housing and
// bands inside the fixture boxes used by the clearance test.
function feeder(stage,rack,feed,shadow){
  const base=scenery('Magnetic rack'), carriage=scenery('Retracting head')
  const [rod,head,housing,post,foot]=rack.boxes
  function solid(part,color,depth=part.half[2]){
    const {center,half,angle,moving}=part
    const group=moving?carriage:base
    group.box(...center,2*half[0],2*half[1],2*depth,color,angle)
  }
  solid(foot,ink)
  base.box(...post.center,.104,2*post.half[1],.108,0x394658)
  solid(housing,0x24324a,.062)
  solid(rod,0xc3ced9)
  solid(head,amber)
  const [x,y,z]=post.center
  const stripe=0x88cfff
  base.box(x-.0525,y,z,.001,y*1.6,.064,ink)
  for(const sign of [-1,1])base.box(x-.0534,y,z+sign*.026,.0012,y*1.46,.005,stripe,0,true)
  for(let j=0;j<6;j++)base.box(x-.0535,.13+j*.031,z,.001,.014,.032,j<3?amber:ivory,0,true)
  for(const sign of [-1,1]){
    base.box(x,y,z+sign*.052,.034,y*1.8,.006,ink)
    base.box(x,y*1.15,z+sign*.056,.008,y*1.03,.002,stripe,0,true)
    base.box(x,.042,z+sign*.111,.205,.002,.016,amber)
    base.box(x,.082,z+sign*.05,.097,.047,.014,ink)
    for(let i=0;i<3;i++)base.box(x+.018,.163+i*.028,z+sign*.056,.05,.009,.002,amber)
  }
  const [a,b,c]=housing.center
  base.box(a,b,c+.06,.154,.094,.006,0x465772,housing.angle)
  base.box(a,b,c+.064,.131,.062,.004,ink,housing.angle)
  for(let i=-2;i<=2;i++){
    const d=i*.023
    base.box(a+d*Math.cos(housing.angle),b+d*Math.sin(housing.angle),c+.067,.012,.035,.003,mint,housing.angle, true)
  }
  if(feed){
    const track=scenery('Feed graduations')
    for(const sign of [-1,1]){
      const side=x+sign*.119
      track.box(side,.001,z-.04,.026,.002,.59,ink)
      track.box(side,.002,z-.04,.008,.001,.58,blue,0,true)
      for(let i=-6;i<=4;i++)
        track.box(side+sign*.04,.002,z+i*.05,i===0?.077:.034,.001,.006,i===0?mint:amber,0,true)
    }
    stage.add(track.finish())
  }
  const frame=base.finish(),moving=carriage.finish(),spot=shadow(x,z,.56,.56)
  stage.add(frame,moving)
  return (seconds,along)=>{
    frame.position.z=along
    moving.position.fromArray(rack.travel).multiplyScalar(rack.slide(seconds))
    moving.position.z+=along
    spot.position.z=z+along
  }
}
function quay(stage){
  const {box:b,finish}=scenery('Sorting lane')
  const front=-1.18,back=1.05
  b(-.065,-.129,2,back-front,.24,8.8,0x192634)
  b(front,-.105,2,.032,.045,8.8,0x275169)
  b(front-.002,-.078,2,.033,.012,8.8,blue,0,true)
  for(let i=-4;i<12;i++){
    const z=i*.6
    b(front+.08,-.002,z,.16,.012,.585,0x424f62)
    b(front-.017,-.114,z,.025,.118,.082,0x2f4255)
    b(front-.03,-.103,z,.01,.034,.04,ivory,0,true)
    b(back,.043,z,.065,.11,.576,0x2e3c4d)
    b(back-.038,.065,z,.012,.025,.56,amber,0,true)
    for(const x of [-.81,.15])if(z>1.4&&z<5.5){
      b(x,.003,z,.017,.005,.49,0xacc5cd)
      b(x,.003,z+.26,.047,.005,.014,0xafc3dc)
    }
    // Leave the pickup bay clear behind the throwing hand.
    if(i%4===0&&i!==0){
      b(back,.139,z,.116,.28,.103,0x24323c)
      b(back,.27,z,.122,.067,.109,ivory,0,true)
      b(back,.313,z,.13,.022,.122,0x425662)
    }
  }
  for(const z of [cfg.middle-.054,cfg.middle+.054])b(-.33,.006,z,1.086,.007,.022,amber)
  for(const z of [1.76,5.39])for(let i=0;i<9;i++)
    b(-.775+i*.113,.002,z,.06,.005,.098,0xec9632)
  stage.add(finish())
  const floor=new T.Mesh(new T.PlaneGeometry(back-front,8.8),new T.ShaderMaterial({
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
    float hash(vec2 p){vec3 a=fract(p.xyx*.1047);a+=dot(a,a.zxy+25.);return fract((a.x+a.y)*a.z);}
    void main(){
      float grit=hash(floor(p*633.)),sweep=hash(floor(p*vec2(9.,738.)));
      vec2 tile=fract(p*vec2(1.4,1.66667)+vec2(.65,.333));
      float groove=smoothstep(.0,.009,min(tile.x,tile.y));
      vec3 c=mix(vec3(.017,.038,.067),vec3(.075,.122,.177),.45+.31*p.x);
      float sheen=pow(max(0.,.5+.5*cos((p.y+p.x*.25+grit*.055)*12.)),9.);
      c+=vec3(.07,.086,.094)*sheen;
      c+=vec3(.53,.17,.025)*exp(-5.*(1.12-p.x));
      c+=vec3(.008,.065,.085)*exp(-8.*(p.x+1.12));
      gl_FragColor=vec4(c*(.74+.35*grit+.21*sweep)*(.54+.46*groove),1.);
      #include <colorspace_fragment>
    }`
  }))
  floor.rotation.x=-Math.PI/2
  floor.position.set(-.065,0,2)
  stage.add(floor)
}

function trolley(stage){
  const {box:b,finish}=scenery('Quay runner')
  const a=cfg.halfWidth,d=cfg.halfDepth
  b(0,-.024,0,2*a,.048,2*d,0x617789)
  b(0,-.088,0,.748,.108,.81,0xe87b18)
  b(0,-.159,0,.694,.057,.743,0x222839)
  for(const s of [-1,1]){
    b(0,-.079,s*.409,.724,.102,.046,ink)
    b(s*.379,-.086,0,.026,.087,.466,ink)
    for(const end of [-1,1]){
      b(s*.329,-.182,end*.317,.146,.136,.183,ink)
      b(s*.403,-.177,end*.317,.018,.087,.102,0x465c75)
      b(s*.415,-.177,end*.317,.009,.034,.04,0xff971b)
      b(s*.323,.001,end*.424,.121,.004,.055,amber)
      b(s*.386,-.091,end*.074,.023,.036,.039,0xeaeeff,0,true)
      b(s*.222,-.079,end*.44,.118,.03,.012,ivory,0,true)
    }
    for(let i=-2;i<=2;i++)b(s*.298,.001,i*.15,.028,.004,.11,ink)
  }
  const bot=finish()
  stage.add(bot)
  const light=new T.MeshBasicMaterial({color:mint})
  const strip=new T.Mesh(new T.BoxGeometry(.016,.029,.772),light)
  strip.position.set(-a,-.022,0)
  bot.add(strip)
  const ring=new T.Mesh(new T.RingGeometry(.155,.172,36),light)
  ring.rotation.x=-Math.PI/2
  ring.position.y=.004
  bot.add(ring)
  return {bot,light}
}


function pool(stage){
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){gl_FragColor=vec4(.002,.007,.014,.89*pow(max(0.,1.-dot(p,p)*4.),2.));}`})
  const g=new T.PlaneGeometry()
  return (x,z,w,d)=>{
    const shadow=new T.Mesh(g,mat)
    shadow.rotation.x=-Math.PI/2
    shadow.position.set(x,.009,z)
    shadow.scale.set(w,d,1)
    stage.add(shadow)
    return shadow
  }
}

// Sample the actual parcel at control ticks. At slow display rates several
// physics ticks may pass between images. Never draw a predicted trajectory.
function trace(){
  const n=27, points=new Float32Array(n*3)
  let count=0
  function sample(game){
    if(game.phase!=='air'){count=0;return}
    points.copyWithin(3,0,-3)
    points.set(game.parcel.position)
    count=Math.min(n,count+1)
  }
  function draw(game,dot){
    const size=game.phase==='air'?Math.max(0,Math.floor((count-1)/3)):0
    for(let i=0;i<size;i++){
      const k=(i+1)*9,s=.022-i*.002
      dot(i,points[k],points[k+1],points[k+2],s)
    }
    return size
  }
  return {sample,draw}
}

export function makeScene(canvas,doc,startFlat=false,face,ballRadius){
  const trail=trace(),views=new Map()
  let current,canSwitch=true
  function select(flat){
    const name=flat?'silhouette':'quay'
    if(!views.has(name)){
      const next=current?canvas.cloneNode(false):canvas
      const context=!flat&&next.getContext('webgl2',{antialias:true,alpha:false})
      if(!flat&&!context){
        canSwitch=false
        return select(true)
      }
      next.dataset.view=name
      next.dataset.face=flat?'shadow':face?'surface':'primitives'
      const view=flat?silhouette(next,doc,trail):quayside(next,doc,trail,context,face,ballRadius)
      views.set(name,{canvas:next,render:view.render})
    }
    current=views.get(name)
    if(canvas!==current.canvas)canvas.replaceWith(current.canvas)
    canvas=current.canvas
  }
  select(startFlat)
  return {sample:trail.sample,render:(game,follow)=>current.render(game,follow),
    get flat(){return canvas.dataset.view==='silhouette'},get canSwitch(){return canSwitch},
    switchView(){select(!this.flat)}}
}

function quayside(canvas,doc,trail,context,face,ballRadius){
  const renderer=new T.WebGLRenderer({canvas,context})
  const camera=new T.PerspectiveCamera(30,1,.05,1080)
  const world=new T.Scene(),stage=new T.Group()
  stage.rotation.y=Math.PI/2
  stage.position.y=.23
  const water=dock(world,{skylineOnly:true})
  world.add(stage)
  quay(stage)
  const pose=coat(stage,doc,face),{bot,light}=trolley(stage)
  const mass=ballRadius?trainingBall(stage,ballRadius):cargo(stage)
  const sparks=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
    new T.MeshBasicMaterial({color:0xffe2a6}),8)
  const matrix=new T.Matrix4()
  sparks.frustumCulled=false
  stage.add(sparks)
  const dot=(i,x,y,z,s)=>sparks.setMatrixAt(i,matrix.makeScale(s,s,s).setPosition(x,y,z))
  const shadow=pool(stage),under=shadow(cfg.lane,0,1.38,1.51),spot=shadow(0,0,.62,.52)
  shadow(.02,.04,1.59,2.06)
  shadow(.366,.45,.45,.49)
  shadow(-.221,-.26,.45,.59)
  shadow(.221,-.26,.45,.59)
  let w=0,h=0,close=false,fixture
  const mirrorAt=new T.Vector3()
  function render(game,follow){
    if(game.rack){
      if(!fixture)fixture=feeder(stage,game.rack,game.feed,shadow)
      fixture(game.rackTime,game.feed?.z??0)
      if(!follow&&game.atRack)follow='rack'
    }
    const refresh=w!==canvas.clientWidth||h!==canvas.clientHeight
    if(refresh){
      w=canvas.clientWidth||1
      h=canvas.clientHeight||1
      renderer.setPixelRatio(Math.min(2,window.devicePixelRatio,1750/w))
      renderer.setSize(w,h,false)
      camera.aspect=w/h
    }
    const cut=refresh||close!==follow
    close=follow
    if(cut){
      const lens=follow==='rack'?Math.max(.91,1.07/camera.aspect)/2.12
        :follow==='hand'?Math.max(.207,.318/camera.aspect)/.735
        :follow?Math.max(.37,.82/camera.aspect)/1.92:Math.max(1.36,3.28/camera.aspect)/6.92
      const field=game.volley&&follow==='hand'?Math.max(.372,.52/camera.aspect)
        :game.volley&&follow==='face'?Math.max(.306,.63/camera.aspect):lens
      camera.fov=2*Math.atan(field)*180/Math.PI
      camera.updateProjectionMatrix()
      if(!follow){
        camera.position.set(4.89,1.46,6.42)
        camera.lookAt(2.52,1.05,0)
      }
    }
    if(typeof follow==='function'){
      // An offline take can place the camera without changing time,
      // the actor, the solver or the dock.
      follow(camera,game)
    }else if(game.volley&&follow==='face'){
      const [x,y,z]=game.ape.sim.headFrame.origin
      camera.position.set(z+1.02,y+.21,1.85-x)
      camera.lookAt(z+.46,y+.176,.35-x)
    }else if(game.volley&&follow==='hand'){
      const [x,y,z]=game.ape.pad
      camera.position.set(z+.24,y+.396,1.01-x)
      camera.lookAt(z+.035,y+.39,-x)
    }else if(follow==='face'){
      portrait(camera,game)
    }else if(follow==='rack'){
      camera.position.set(1.44,1.324,2.23)
      camera.lookAt(.812,1.003,.20)
    }else if(follow==='hand'){
      const [x,y,z]=game.ape.pad
      camera.position.set(z+.345,y+.16,.65-x)
      camera.lookAt(z+.046,y+.276,-x)
    }else if(follow){
      const [x,y,z]=game.parcel.position
      camera.position.set(z+.68,y+.51,1.78-x)
      camera.lookAt(z,y+.25,-x)
    }
    if(cut||follow){
      camera.updateMatrixWorld()
    }
    pose(game)
    sparks.count=trail.draw(game,dot)
    sparks.visible=sparks.count>0
    if(sparks.visible)sparks.instanceMatrix.needsUpdate=true
    bot.position.fromArray(game.bot)
    mass.position.fromArray(game.parcel.position)
    mass.quaternion.fromArray(game.parcel.rotation)
    if(game.volley){
      mass.userData.axis=game.axis
      mass.userData.amount=game.amount
    }
    const landed=game.phase==='return'||game.phase==='done'
    light.color.set(landed?(game.arrival.hit?mint:0xff7265):game.cue?mint:amber)
    under.position.z=bot.position.z
    spot.position.set(mass.position.x,landed&&game.arrival.hit?cfg.deck+.008:.011,mass.position.z)
    spot.visible=(!game.rack||game.rackTime>0||game.shot>0)&&!game.arrival?.water
    stage.visible=false
    const reflect=typeof follow==='function'||cut||camera.position.distanceToSquared(mirrorAt)>.01
    if(reflect)mirrorAt.copy(camera.position)
    water(game.elapsed,camera,renderer,reflect)
    stage.visible=true
    renderer.render(world,camera)
    return renderer.info.render
  }
  return {render}
}
