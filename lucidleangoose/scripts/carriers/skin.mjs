import { Vector3, Matrix4, Quaternion } from 'three'
import { J } from '../../src/engine/characters/gait.js'

// Canonical unit-stature space for both the baked surface and the rig.
// A single axis fixes the swing but leaves one degree of freedom for roll.
export function bindFigure(profile, { free = false } = {}) {
  const { root, height: H, limbs } = profile
  const transforms = new Float32Array(14 * 16)
  const m = new Matrix4(),
    q = new Quaternion()
  const a = new Vector3(),
    b = new Vector3(),
    offset = new Vector3()
  const bones = []
  const normal = new Vector3(), inward = new Vector3(), cross = new Vector3()
  const twist = new Quaternion()
  function bone(id, start, end, source, target, side = 0, fraction = 0) {
    const x = new Vector3(...start)
    const axis = new Vector3(...end).sub(x).normalize()
    bones[id] = (frame) => {
      a.fromArray(frame.joints, 3 * source).divideScalar(H)
      if (target < 0) b.fromArray(frame.tips[-target - 1])
      else b.fromArray(frame.joints, 3 * target)
      b.divideScalar(H).sub(a).normalize()
      q.setFromUnitVectors(axis, b)
      if (free && side) {
        // In the carry bake both palms face +Y. On a free swing turn
        // the palm inward and slightly back. Turn around the solved
        // axis so the elbow, wrist and fingertip keep their positions.
        normal.set(0, 1, 0).applyQuaternion(q)
        inward.set(-side, 0, -.12)
        const angle = Math.atan2(b.dot(cross.crossVectors(normal, inward)), normal.dot(inward))
        q.premultiply(twist.setFromAxisAngle(b, fraction * angle))
      }
      offset.copy(x).applyQuaternion(q).negate().add(a)
      m.makeRotationFromQuaternion(q)
        .setPosition(offset)
        .toArray(transforms, id * 16)
    }
  }
  // Both trunk regions follow the trunk inclination. Rotate the two
  // crossbars about it independently, including counter-rotation at hips.
  const across = new Vector3(),
    up = new Vector3(),
    front = new Vector3()
  const roll = new Matrix4()
  const pivot = limbs[0].shoulder[1]
  function trunk(id, left, right) {
    bones[id] = (frame) => {
      const { joints } = frame
      a.fromArray(joints, 3 * J.pelvis).divideScalar(H)
      up.fromArray(joints, 3 * J.chest)
        .divideScalar(H)
        .sub(a)
        .normalize()
      across.fromArray(joints, 3 * left).sub(b.fromArray(joints, 3 * right))
      front.crossVectors(across, up).normalize()
      across.crossVectors(up, front)
      m.makeBasis(across, up, front)
      offset.fromArray(root).applyMatrix4(m).negate().add(a)
      m.setPosition(offset)
      if (id === 1 && frame.bank) {
        const angle = frame.bank
        roll.makeRotationZ(angle).setPosition(pivot*Math.sin(angle), pivot*(1-Math.cos(angle)), 0)
        m.multiply(roll)
      }
      m.toArray(transforms, id * 16)
    }
  }
  trunk(0, J.lHip, J.rHip)
  trunk(1, J.lShoulder, J.rShoulder)
  for (const { s, hip, knee, ankle, shoulder, elbow, wrist } of limbs) {
    const i = s > 0 ? 2 : 8,
      side = s > 0 ? 'l' : 'r'
    const j = (part) => J[side + part]
    bone(i, hip, knee, j('Hip'), j('Knee'))
    bone(i + 1, knee, ankle, j('Knee'), j('Ankle'))
    bone(i + 2, ankle, [ankle[0], 0.01 / H, ankle[2] + 0.85 * 0.13], j('Ankle'), j('Toe'))
    bone(i + 3, shoulder, elbow, j('Shoulder'), j('Elbow'))
    // Split the roll across the forearm and hand. Putting the whole
    // rotation at the wrist pinches the blended skin around the joint.
    bone(i + 4, elbow, wrist, j('Elbow'), j('Wrist'), s, .5)
    bone(
      i + 5,
      wrist,
      wrist.map((v, k) => v + v - elbow[k]),
      j('Wrist'),
      s > 0 ? -1 : -2,
      s,
      1,
    )
  }
  return (frame) => {
    for (const fn of bones) fn(frame)
    return transforms
  }
}

// Two draws, no per-frame vertex upload. 12 bytes per vertex and two
// unsigned bytes per index. Positions are signed in 1/20000 stature.
const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 joint;
uniform mat4 bone[14];
uniform vec3 response[11];
uniform vec2 padShift;
uniform vec4 flex[2]; // fractional peak radius change, calf/tibialis/vasti/hamstrings
uniform vec3 legs[6]; // rest hip, knee and ankle, per leg
uniform float inverseHeight;
uniform vec4 view; // viewport scale xy, offset xy
uniform mat3 rotate;
out vec3 n;
out vec3 world;
out vec3 rest;
// The samples are in actor axes. Ease off at joints, hands and soles.
float band(float x,float a,float b,float c){
  return smoothstep(a,b,x)*(1.-smoothstep(b,c,x));
}
vec3 tissue(int id, vec3 p) {
  if(id<2){
    float front=smoothstep(-.048,.052,p.z);
    float middle=1.-smoothstep(.065,.145,abs(p.x));
    float hip=band(p.y,.415,.52,.625);
    float waist=band(p.y,.50,.614,.729);
    float rib=band(p.y,.627,.727,.808);
    return response[0]*waist*(.28+.72*front)*middle
          +response[1]*rib*(.30+.55*front)*middle
          +response[2]*hip*(.85-.58*front);
  }
  int side=id>=8?1:0;
  int part=id-2-6*side;
  if(part==0)return response[3+side]*.72*band(p.y,.29,.405,.53);
  if(part==1)return response[5+side]*.63*band(p.y,.064,.197,.286);
  if(part==3)return response[7+side]*.74*band(p.y,.621,.696,.798);
  if(part==4)return response[9+side]*.55*band(p.z,.006,.073,.148);
  return vec3(0.);
}
// Bind the surface to each side of the bone separately. Leave a rigid
// cuff over the joint and fade into the tendon at the distal end.
vec3 flexion(int id,vec3 p){
  int side=id>=8?1:0;
  int part=id-2-6*side;
  if(part<0||part>1)return vec3(0.);
  int k=side*3+part;
  vec3 d=legs[k+1]-legs[k];
  float t=dot(p-legs[k],d)/max(1.e-6,dot(d,d));
  vec3 r=p-(legs[k]+d*t);
  vec4 f=flex[side];
  float front=smoothstep(-.014,.014,r.z);
  float fwd=part==1?f.y*band(t,.12,.39,.76):f.z*band(t,.11,.48,.89);
  float aft=part==1?f.x*band(t,.07,.34,.73):f.w*band(t,.10,.41,.85);
  return r*mix(aft,fwd,front)*(part==1?.78:.55);
}
void main(){
  float w=joint.z/255.;
  mat4 skin=bone[int(joint.x)]*(1.-w)+bone[int(joint.y)]*w;
  rest=position/20000.;
  vec3 shift=mix(tissue(int(joint.x),rest),tissue(int(joint.y),rest),w);
  vec3 bulge=mix(flexion(int(joint.x),rest),flexion(int(joint.y),rest),w);
  world=(skin*vec4(rest+bulge,1.)).xyz+shift*inverseHeight;
  if((joint.x==4.||joint.x==10.) && any(notEqual(padShift,vec2(0.)))){
    float dy=joint.x==4.?padShift.x:padShift.y;
    world.y=max(0.,world.y+dy*(1.-smoothstep(.011,.039,rest.y)));
  }
  vec3 p=rotate*world;
  gl_Position=vec4(p.xy*view.xy+view.zw,-p.z,1.);
  n=rotate*mat3(skin)*normal;
}`
const pixel = `#version 300 es
precision highp float;
in vec3 n;
in vec3 world;
in vec3 rest;
uniform bool loaded;
out vec4 color;
void main(){
  vec3 N=normalize(n);
  float key=dot(N,normalize(vec3(.55,.75,.42)));
  float fill=max(0.,dot(N,normalize(vec3(-.85,.4,-.12))));
  float rim=pow(1.-max(0.,N.z),3.);
  float ink=smoothstep(-.68,.94,key);
  vec3 dark=loaded?vec3(.19,.075,.088):vec3(.04,.115,.145);
  vec3 light=loaded?vec3(.92,.472,.254):vec3(.37,.608,.624);
  vec3 c=mix(dark,light,ink)*(.75+.25*smoothstep(0.,.8,world.y));
  c+=vec3(.29,.21,.12)*pow(max(key,0.),7.);
  c+=vec3(.36,.36,.25)*fill*fill;
  c=mix(c,vec3(.13,.08,.081),rim*.85);
  // Pigment moves with the surface, even at a stationary silhouette.
  float s=dot(rest,vec3(432.,198.,305.));
  float t=dot(rest,vec3(-280.,353.,226.));
  float hatch=sin(s)*(1.-smoothstep(1.5,3.,fwidth(s)));
  float crosshatch=sin(t)*(1.-smoothstep(1.5,3.,fwidth(t)));
  c-=.056*(1.-ink)*(smoothstep(.46,.84,hatch)+(1.-ink)*smoothstep(.52,.87,crosshatch));
  color=vec4(c,1.);
}`

export function stage(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, pixel],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  const uniform = (name) => gl.getUniformLocation(program, name)
  const view = uniform('view'),
    rotate = uniform('rotate'),
    bone = uniform('bone[0]'),
    response = uniform('response[0]'),
    inverseHeight = uniform('inverseHeight'),
    loaded = uniform('loaded')
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const vb = gl.createBuffer(),
    eb = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, vb)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb)
  function field(id, type, normal, offset) {
    gl.enableVertexAttribArray(id)
    gl.vertexAttribPointer(id, 3, type, normal, 12, offset)
  }
  field(0, gl.SHORT, false, 0)
  field(1, gl.BYTE, true, 6)
  field(2, gl.UNSIGNED_BYTE, false, 9)
  const padShift = uniform('padShift')
  const flex = uniform('flex[0]'), legs = uniform('legs[0]')
  const changes = new Float32Array(8)
  let count = 0
  return {
    install(data, profile) {
      gl.useProgram(program)
      gl.bindVertexArray(null)
      if (profile) {
        const segments = [1,-1].flatMap(sign => {
          const l = profile.limbs.find(limb => limb.s === sign)
          return [...l.hip, ...l.knee, ...l.ankle]
        })
        gl.uniform3fv(legs, segments)
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, vb)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb)
      const bytes = new DataView(data)
      if (bytes.getUint32(0) !== 0x4c475731) throw Error('Missing LGW1 surface')
      const size = bytes.getUint32(4, true) * 12
      gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data, 8, size), gl.STATIC_DRAW)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data, 8 + size), gl.STATIC_DRAW)
      count = (data.byteLength - 8 - size) / 2
    },
    start(rotation) {
      gl.useProgram(program)
      gl.bindVertexArray(null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix3fv(rotate, false, rotation)
    },
    draw(index, transforms, sx, sy, dx, dy, offset, height, fibres, pads) {
      gl.uniform2f(padShift,pads?.[0]??0,pads?.[1]??0)
      for (let i=0;i<8;i++) changes[(i%2)*4+(i>>1)]=fibres ? fibres[i].scale-1 : 0
      gl.uniform4fv(flex,changes)
      gl.uniformMatrix4fv(bone, false, transforms)
      if (offset) gl.uniform3fv(response, offset)
      gl.uniform1f(inverseHeight, offset ? 1 / height : 0)
      gl.uniform4f(view, sx, sy, dx, dy)
      gl.uniform1i(loaded, index)
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0)
    },
  }
}
