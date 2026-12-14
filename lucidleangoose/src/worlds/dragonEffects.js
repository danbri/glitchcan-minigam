import * as T from 'three'
import { random } from '../engine/nature.js'

// Advect a band-limited 3D density field from the throat. March only
// inside the beam box and integrate front-to-back, in local coordinates.
function fireVolume() {
  const rng = random(7709)
  const noise = new T.Data3DTexture(
    Uint8Array.from({ length: 48 ** 3 }, () => rng() * 256),
    48,
    48,
    48,
  )
  noise.format = T.RedFormat
  noise.wrapS = noise.wrapT = noise.wrapR = T.RepeatWrapping
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: {
      density: { value: noise },
      elapsed: { value: 0 },
      power: { value: 0 },
      extent: { value: new T.Vector3() },
    },
    vertexShader: `
      varying vec3 eye,entry;
      void main(){
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        entry=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      precision highp sampler3D;
      varying vec3 eye,entry;
      uniform vec3 extent;
      uniform sampler3D density;
      uniform float elapsed,power;
      float plume(vec3 p) {
        p.xy*=1.58;
        p.z-=elapsed*6.;
        vec3 q=p/48.;
        vec3 flow=vec3(elapsed*.017,-elapsed*.037,-elapsed*.091);
        q.xy+=.008*vec2(cos(p.z*3.),sin(p.z*4.));
        return .53*texture(density,q*1.5).r+
               .28*texture(density,q*3.4+flow).r+
               .13*texture(density,q*8.-flow).r+
               .06*texture(density,q*14.).r;
      }
      void main(){
        bool inside=all(lessThan(abs(eye),vec3(.5)));
        if(gl_FrontFacing==inside) discard;
        vec3 rd=normalize((entry-eye)*extent);
        vec3 p=(inside?eye:entry)*extent;
        vec3 farT=(sign(rd)*extent*.5-p)/(rd+vec3(.000001));
        float ds=min(farT.x,min(farT.y,farT.z))/28.;
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        p.z+=extent.z*.5;
        p+=rd*ds*jitter;
        vec4 accum=vec4(0.);
        for(int i=0;i<28;i++){
          float s=p.z/extent.z;
          float r=length(p.xy);
          float radius=(.16+min(1.38,p.z*.245))*(.48+.52*power);
          float d=r/max(radius,.001);
          if(d<1.8){
            float n=plume(p);
            float heat=1.28-d*1.03+(n-.5)*2.82-s*s*.43;
            heat-=smoothstep(.76,1.,s)*1.1;
            heat-=.63*(1.-smoothstep(0.,.08,s));
            float fog=max(0.,heat+.21);
            float a=(1.-exp(-fog*fog*ds*6.))*power;
            vec3 color=mix(vec3(.28,.008,.001),vec3(1.7,.093,.001),smoothstep(.0,.41,heat));
            color=mix(color,vec3(2.,.87,.07),smoothstep(.27,.84,heat));
            color=mix(color,vec3(2.4,1.88,.98),smoothstep(.78,1.42,heat));
            accum+=(1.-accum.a)*vec4(color,1.)*a;
            if(accum.a>.985)break;
          }
          p+=rd*ds;
        }
        gl_FragColor=vec4(accum.rgb/max(.001,accum.a),accum.a);
        #include <colorspace_fragment>
      }`,
  })
  const jet = new T.Mesh(new T.BoxGeometry(), material)
  material.addEventListener('dispose', () => noise.dispose())
  jet.renderOrder = 13
  const z = new T.Vector3(0, 0, 1),
    axis = new T.Vector3()
  jet.flow = (time, power, source, dest) => {
    jet.visible = power > 0.02
    if (!jet.visible) return
    axis.subVectors(dest, source)
    const dist = Math.min(11, axis.length() + 1.1) * (0.44 + 0.56 * Math.min(power * 2, 1))
    axis.normalize()
    jet.quaternion.setFromUnitVectors(z, axis)
    jet.position.copy(source).addScaledVector(axis, dist * 0.5 - 0.18)
    const side = Math.min(4.75, 0.95 + dist * 0.68)
    jet.scale.set(side, side, dist)
    material.uniforms.extent.value.copy(jet.scale)
    material.uniforms.power.value = Math.min(1, power)
    material.uniforms.elapsed.value = time
  }
  return jet
}

function glow(color) {
  const m = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(color) }, brightness: { value: 1 } },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 st;
      void main(){
        st=uv*2.-1.;
        vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
        v.xy+=position.xy*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform vec3 tint;uniform float brightness;
      varying vec2 st;
      void main(){
        float r=dot(st,st);
        gl_FragColor=vec4(tint,brightness*(.43*exp(-4.1*r)+.48*exp(-19.*r)+.34*exp(-90.*r)));
        #include <colorspace_fragment>
      }`,
  })
  const screen = new T.Mesh(new T.PlaneGeometry(), m)
  screen.renderOrder = 15
  screen.set = (pos, size, strength) => {
    screen.position.copy(pos)
    screen.scale.setScalar(size)
    screen.visible = strength > 0.01
    m.uniforms.brightness.value = strength
  }
  return screen
}

function sparks() {
  const count = 680,
    rng = random(80219),
    g = new T.BufferGeometry()
  const info = Float32Array.from({ length: count * 4 }, () => rng())
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3))
  g.setAttribute('seed', new T.BufferAttribute(info, 4))
  const m = new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      power: { value: 0 },
      origin: { value: new T.Vector3() },
      hit: { value: new T.Vector3() },
      size: { value: 600 },
    },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float clock,power,size;
      uniform vec3 origin,hit;
      attribute vec4 seed;
      varying float light;
      void main(){
        vec3 p;
        float theta=seed.x*6.283;
        float height=fract(seed.y+clock*(.045+.077*seed.z));
        float scale=.012+seed.w*seed.w*.052;
        if(seed.w<.61) {
          float a=fract(seed.y+clock*(1.+seed.z));
          vec3 dir=vec3(sin(theta),seed.z*1.3,cos(theta));
          if(seed.w<.29){
            p=hit+dir*a*3.3;
            p.y-=a*a*3.;
          }else{
            p=mix(origin,hit,a)+dir*(a*.77+.08);
          }
          light=power*1.5*(1.-a)*smoothstep(-.1,.1,p.y);
          scale+=.018;
        }else{
          float r=5.+seed.z*10.;
          p=vec3(sin(theta)*r+1.4*sin(height*8.+seed.y*29.+clock*.42),height*11.-.35,cos(theta)*r);
          light=smoothstep(0.,.08,height)*(1.-height)*(.65+.28*sin(6.*clock+38.*seed.z));
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(size*scale/max(.1,-eye.z),1.6,19.);
        light*=smoothstep(.7,3.,-eye.z);
      }`,
    fragmentShader: `
      varying float light;
      void main(){
        vec2 st=gl_PointCoord-.5;
        float r=length(st);
        gl_FragColor=vec4(1.,.23+.6*exp(-r*r*18.),.044,light*(1.-smoothstep(.05,.5,r)));
      }`,
  })
  const points = new T.Points(g, m)
  points.renderOrder = 16
  points.frustumCulled = false
  points.onBeforeRender = (r) => {
    m.uniforms.size.value = r.domElement.height
  }
  return points
}

export function dragonEffects() {
  const object = new T.Group(),
    jet = fireVolume(),
    motes = sparks()
  const flare = glow(0xff5307),
    blast = glow(0xff4605),
    light = glow(0x32cbff)
  const breath = new T.PointLight(0xff6425, 0, 6, 1.6)
  const glint = new T.PointLight(0x15dffc, 0, 3, 1.6)
  const mouthLight = new T.Vector3(),
    end = new T.Vector3()
  const scorch = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms: { heat: { value: 0 } },
      vertexShader: `varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;uniform float heat;
      void main(){
        vec2 p=st*22.;
        float n=sin(p.x+sin(p.y*.6))*.09+sin(p.y+sin(p.x*1.32))*.044;
        float r=length(st);
        gl_FragColor=vec4(1.,.13+.31*exp(-5.*r),.017,heat*max(0.,1.-r+n)*(1.-smoothstep(.7,1.,r)));
      }`,
    }),
  )
  scorch.rotation.x = -Math.PI / 2
  scorch.scale.setScalar(4)
  object.add(jet, motes, flare, blast, light, breath, glint, scorch)
  function update(p, lure, mouth, enabled, showLure, dt, viewer, crystal) {
    const power = enabled ? p.fire : 0
    const flicker = 0.96 + 0.1 * Math.sin(55 * p.time) + 0.044 * Math.cos(84 * p.time)
    end.copy(p.aim)
    const length = mouth.distanceTo(end)
    if (length > 9) end.lerp(mouth, 1 - 9 / length)
    if (viewer.distanceTo(end) < 1.7) end.lerp(mouth, 0.48)
    mouthLight.lerpVectors(p.head, mouth, 0.76)
    breath.position.copy(mouthLight)
    breath.intensity = enabled ? flicker * (0.24 + 0.38 * p.jaw + power * 8.8) : 0
    jet.flow(p.time, power, mouthLight.lerpVectors(p.head, mouth, 0.58), end)
    flare.set(breath.position, 1.9 + power * 1.85, enabled ? 0.17 + p.jaw * 0.15 + power * 0.82 : 0)
    blast.set(end, 3.3 + 2 * power, power * 0.96)
    const u = motes.material.uniforms
    u.clock.value = p.time
    u.power.value = power
    u.origin.value.copy(mouth)
    u.hit.value.copy(end)
    const heat = scorch.material.uniforms.heat
    heat.value *= Math.exp(-dt * 1.05)
    if (power > 0.1 && end.y < 0.88) {
      scorch.position.set(end.x, 0.135, end.z)
      heat.value = Math.max(heat.value, power * 0.97)
    }
    scorch.visible = heat.value > 0.018
    const lit = showLure && lure.visible
    if (Array.isArray(crystal) && crystal.length === 3) {
      glint.color.fromArray(crystal)
      light.material.uniforms.tint.value.copy(glint.color)
    }
    light.set(lure.pos, 1.74 + lure.impulse, 0.8 * lit)
    glint.position.copy(lure.pos)
    glint.intensity = lit ? 1.76 + lure.impulse * 2 : 0
  }
  return { object, update }
}
