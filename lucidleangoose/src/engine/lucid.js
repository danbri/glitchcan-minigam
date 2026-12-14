import { implicit } from './implicit.js'
import { createFieldLayers } from './field-program.js'
// A Lucid scene is a depth-writing implicit object. Its local coordinate
// system follows its parent and it can share a world with other renderers.
import * as T from 'three'
import { vertexShader } from './sdf-shader.js'
import { compileLucid } from './lucid-compiler.js'
import { createLucidFlow, validateDocument } from './lucid-flow.js'
import { createLucidState } from './lucid-rig.js'
import { lucidCamera } from './lucid-camera.js'
import { fromLucid } from './sdf-lucid.js'
import { compileSDF } from './sdf-graph.js'

const fragmentShader = (field) => /* glsl */ `
  varying vec3 vExit, vOrigin;
  uniform mat4 projectionMatrix, modelViewMatrix;
  uniform mat3 normalMatrix;
  uniform vec3 lcLower, lcUpper;
  uniform float lcRadius, lcStride, lcFloor;
  uniform int lcLimit;
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
    uniform float logDepthBufFC;
  #endif
  #include <fog_pars_fragment>

  ${field.glsl}

  // Sample at the tetrahedron's four vertices to recover a normal.
  vec3 tetra(int i) {
    return vec3(i==1||i==4 ? 1.:-1., i<3 ? 1.:-1., i%2==1 ? 1.:-1.);
  }
  void main() {
    vec3 ro=vOrigin;
    float end=length(vExit-ro);
    vec3 rd=(vExit-ro)/end;
    vec3 inv=1./mix(rd,vec3(1e-9),lessThan(abs(rd),vec3(1e-9)));
    vec3 entry=min((lcLower-ro)*inv,(lcUpper-ro)*inv);
    #ifdef USE_REVERSED_DEPTH_BUFFER
      float nearNDC = 1.;
    #else
      float nearNDC = -1.;
    #endif
    float nearZ=(nearNDC*projectionMatrix[3][3]-projectionMatrix[3][2])/
                (projectionMatrix[2][2]-nearNDC*projectionMatrix[2][3]);
    float t=max(max(entry.x,entry.y),max(entry.z,nearZ/(mat3(modelViewMatrix)*rd).z));
    vec3 p=ro, normalSum=vec3(0.), albedo=vec3(0.);
    float eps=lcRadius*.0006;
    float ao=1.;
    int phase=0;
    bool ground=false;
    // Use one map call site for the entire loop. Duplicating a large
    // parametric assembly for every normal sample overwhelms some drivers.
    for(int i=0;i<lcLimit+6;i++) {
      if(phase==0 && (t>end || i>=lcLimit)) break;
      vec3 probe;
      float reach=(phase==5?.026:.114)*lcRadius;
      if(phase==0){
        p=ro+rd*t;
        eps=clamp(.00034*t,.000065*lcRadius,.003*lcRadius);
        probe=p;
      } else if(phase<=4) probe=p+tetra(phase)*(eps*.85);
      else probe=p+normalSum*reach;
      vec4 hit=lucidMap(probe);
      bool floorHit=probe.y-lcFloor < hit.x;
      if(floorHit) hit=vec4(probe.y-lcFloor, .065,.103,.155);
      if(phase==0) {
        if(abs(hit.x)>eps){
          t+=max(eps*.5,abs(hit.x)*lcStride);
          continue;
        }
        albedo=max(vec3(0.),hit.yzw);
        ground=floorHit;
      } else if(phase<=4){
        normalSum+=tetra(phase)*hit.x;
        if(phase==4){
          normalSum=length(normalSum)>.000001*lcRadius?normalize(normalSum):-rd;
          if(dot(normalSum,rd)>0.) normalSum=-normalSum;
        }
      } else {
        ao*=mix(phase==5?.63:.74,1.,clamp(hit.x/reach,0.,1.));
      }
      phase++;
      if(phase==7) break;
    }
    if(phase!=7) discard;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    vec4 clip=projectionMatrix*eye;
    #ifdef USE_REVERSED_DEPTH_BUFFER
      gl_FragDepth=clip.z/clip.w;
    #else
      gl_FragDepth=.5+.5*clip.z/clip.w;
      #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
        if(!isOrthographic) gl_FragDepth=log2(1.+clip.w)*logDepthBufFC*.5;
      #endif
    #endif
    mat3 cameraToWorld=transpose(mat3(viewMatrix));
    vec3 n=normalize(cameraToWorld*normalMatrix*normalSum);
    vec3 viewDir=normalize(-cameraToWorld*mat3(modelViewMatrix)*rd);
    vec3 key=normalize(vec3(-.52,.87,.56));
    vec3 edge=normalize(vec3(.64,.69,-.72));
    float keyLight=clamp(.07+.93*dot(n,key),0.,1.);
    float rim=pow(1.-clamp(dot(n,viewDir),0.,1.),3.);
    vec3 sky=mix(vec3(.14,.106,.144),vec3(.42,.52,.68),n.y*.5+.5);
    float shine=pow(max(0.,dot(n,normalize(viewDir+key))),46.);
    float kicker=pow(max(0.,dot(n,normalize(viewDir+edge))),26.);
    vec3 rgb=albedo*(sky+keyLight*vec3(1.07,.945,.82)+vec3(.3,.51,.66)*max(0.,dot(n,edge)));
    rgb+=.17*shine*keyLight+vec3(.54,.83,1.)*(kicker*.39+.32*rim);
    rgb=rgb*ao+max(vec3(0.),albedo-1.)*.52;
    if(ground) {
      vec2 st=p.xz*4./lcRadius;
      vec2 bars=abs(fract(st-.5)-.5)/max(fwidth(st),vec2(.0001));
      float grid=1.-smoothstep(.0,1.,min(bars.x,bars.y));
      rgb=albedo*(.66+.42*grid)*ao;
    }
    // Roll off the key light gently, retaining colour on pale surfaces.
    vec3 high=max(rgb-.58,vec3(0.));
    rgb=min(rgb,vec3(.58))+.42*(1.-exp(-high/.42));
    float mist=smoothstep(2.5,11.5,length(p-.5*(lcUpper+lcLower))/lcRadius);
    rgb=mix(rgb,vec3(.066,.113,.165),mist);
    gl_FragColor=vec4(rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float vFogDepth=-eye.z;
    #include <fog_fragment>
  }
`

export function createLucid(doc, { params = {}, stage = false, radius, center, steps, stride } = {}) {
  if (doc.fieldVersion === 1) return implicit(doc, params)
  validateDocument(doc)
  const view = lucidCamera(doc)
  const state = createLucidState(doc, params)
  const layers = createFieldLayers((isShown) => {
    const next = compileLucid(doc, state.values, { layers, isShown })
    for (const key of Object.keys(field.uniforms)) delete uniforms[key]
    Object.assign(uniforms, next.uniforms)
    material.fragmentShader = fragmentShader(next)
    material.needsUpdate = true
    mesh.lucidField = field = next
    mesh.editRevision++
  })
  let field = compileLucid(doc, state.values, { layers })
  const r = radius ?? view.radius
  const origin = new T.Vector3().fromArray(center ?? view.target)
  const hasStage = stage && doc.physics?.enabled && !JSON.stringify(doc.root).match(/"type":"plane"/)
  const extent = r * (field.unbounded || hasStage ? 12 : 3.25)
  const floor = hasStage ? (doc.physics.groundY ?? -2) : -1e19
  const limit = steps ?? (field.displaced ? 120 : 96)
  const damping = stride ?? (field.displaced ? 0.67 : field.unbounded ? 0.8 : 0.96)
  if (!(
    Number.isFinite(r) &&
    r > 0 &&
    Number.isInteger(limit) &&
    limit > 0 &&
    limit <= 512 &&
    damping > 0 &&
    damping <= 1 &&
    Number.isFinite(floor)
  ))
    throw Error('Invalid Lucid render settings')
  const geometry = new T.BoxGeometry(extent * 2, extent * 2, extent * 2)
  geometry.translate(...origin)
  geometry.computeBoundingBox()
  const uniforms = {
    ...T.UniformsUtils.clone(T.UniformsLib.fog),
    ...field.uniforms,
    lcRadius: { value: r },
    lcLower: { value: geometry.boundingBox.min },
    lcUpper: { value: geometry.boundingBox.max },
    lcLimit: { value: limit },
    lcStride: { value: damping },
    lcFloor: { value: floor },
  }
  const material = new T.ShaderMaterial({
    name: 'Lucid',
    side: T.BackSide,
    fog: true,
    vertexShader,
    fragmentShader: fragmentShader(field),
    uniforms,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.name = doc.title ?? 'Lucid'
  mesh.lucidDocument = doc
  mesh.definitionLayers = layers
  mesh.lucidField = field
  mesh.lucidState = state
  mesh.editRevision = 0
  mesh.lucidAnimated = !!(field.animated || state.animated)
  // Parameter edits and resets must be visible even when playback is paused.
  for (const key of ['set', 'reset', 'step', 'impulse']) {
    const op = state[key]?.bind(state)
    if (op)
      state[key] = (...args) => {
        const result = op(...args)
        if (key !== 'step') mesh.editRevision++
        field.update(state.values)
        return result
      }
  }
  field.update(state.values)
  mesh.toLucid = () => {
    const copy = structuredClone(doc)
    for (const [name, param] of Object.entries(copy.params ?? {})) {
      if (
        param &&
        typeof param === 'object' &&
        'value' in param &&
        Object.hasOwn(state.params ?? state.values, name)
      )
        param.value = structuredClone((state.params ?? state.values)[name])
    }
    return copy
  }
  mesh.toFlow = () => createLucidFlow(mesh.toLucid())
  // Preserve Lucid Goose's pose export for the original portable subset.
  const portable = () => fromLucid(doc, state.values)
  try {
    compileSDF(portable())
    mesh.toGraph = () => structuredClone(portable())
  } catch {
    /* Advanced fields are exchanged as Lucid documents. */
  }
  mesh.dispose = () => {
    geometry.dispose()
    material.dispose()
  }
  return mesh
}

// A quiet studio backdrop for inspecting artwork. It never writes depth,
// so intersecting the field with opaque geometry still works.
function studio() {
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 v; void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 v;
      void main(){
        vec2 d=v+vec2(.12,-.21);
        vec3 low=vec3(.005,.011,.028);
        vec3 high=vec3(.061,.116,.185);
        vec3 color=mix(low,high,exp(-1.46*dot(d,d)));
        color+=vec3(.006,.022,.021)*max(0.,v.x+.28);
        color+=vec3(.034,.018,.04)*max(0.,-v.x+.22)*max(0.,.66-v.y);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  backdrop.frustumCulled = false
  backdrop.renderOrder = -1000
  return backdrop
}

export function openLucid(world, doc, pose = null) {
  let mesh = world.add('sdf', createLucid(doc, { stage: true }))
  // The callback and fieldView below follow this binding across edits.
  // Compile off-scene so a rejected candidate never replaces the last frame.
  world.replaceLucid = (next) => {
    const view = lucidCamera(next)
    const replacement = createLucid(next, { stage: true })
    replacement.visible = mesh.visible
    const layer = world.layers.get('sdf')
    layer.delete(mesh)
    layer.add(replacement)
    world.objects.set('sdf', replacement)
    mesh.removeFromParent()
    mesh.dispose()
    mesh = replacement
    world.scene.add(mesh)
    return view
  }
  // Preview a driven assembly at the origin using the same channel source
  // as its scene actor. The world-space path stays outside the field.
  if (pose && mesh.program) {
    mesh.lucidAnimated = true
    world.animate((_, dt) => {
      pose.step(dt)
      mesh.setChannels(pose.channels)
    })
  } else world.animate((_, dt) => mesh.lucidState.step(dt))
  if (mesh.program)
    world.fieldView = () => ({ environment: 'studio', programs: mesh.visible ? [mesh.program] : [] })
  else {
    world.scene.add(studio())
    world.fieldView = () => ({ environment: 'studio', programs: [] })
  }
  return { ...lucidCamera(doc), lucid: true }
}
