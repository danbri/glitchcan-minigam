// All articulated tasks use CAST[0]. Static labels, axes, link masses
// and moment-arm membership come from rummage/examples/hand_table.rs.
// Offsets and live values follow rummage/hands-bin/src/lib.rs::hand_state.
import { Matrix4, Vector3 } from 'three'
import table from './hand-table.json' with { type: 'json' }
import frames from '../../../docs/studies/hands/hand-frames.json' with { type: 'json' }

export { frames as handRestFrames }

// The original 49 frames precede the touch/tension data. Additional
// frames and the four CMC angles use the extension in play::append_hands.
export const frameOffset = b => b >= 58 ? 1140 + 12*(b-58) : b >= 56 ? 1114 + 12*(b-56) : b < 49 ? 12*b : b < 54 ? 1002 + 12*(b-49) : 1088 + 12*(b-54)
const extended = s => s.length >= 1067 && (s[1062] === 76 || s[1062] >= 78)
const rad = Math.PI / 180
const digits = ['index', 'middle', 'ring', 'little', 'thumb']
const segment = (i) =>
  i === 15
    ? 'palm'
    : digits[Math.floor(i / 3)] +
      ' ' +
      (i < 12 ? ['proximal', 'middle', 'distal'] : ['metacarpal', 'proximal', 'distal'])[i % 3]

// Remove rotations on the same link in reverse order. This retains the palm
// roll, thumb opposition and left axis signs from the actual solve.
function planes(s, joints, angles) {
  const rotations = new Map(),
    out = []
  for (let i = joints.length - 1; i >= 0; i--) {
    const [, , b, axis, sign, skew=0] = joints[i]
    const R =
      rotations.get(b) ?? Array.from({ length: 3 }, (_, c) => [3, 6, 9].map((k) => s[frameOffset(b) + k + c]))
    function turn(k, angle) {
      const p=(k+1)%3, q=(p+1)%3
      const c=Math.cos(angle), s=Math.sin(angle), x=R[p], y=R[q]
      R[p]=x.map((v,j)=>c*v+s*y[j])
      R[q]=y.map((v,j)=>c*v-s*x[j])
    }
    if (skew) turn(2,skew)
    turn(axis,-angles[i]*sign)
    const u = axis === 1 ? R[0] : R[1].map((v) => -v)
    const v = u.map(
      (_, k) => sign * (R[axis][(k + 1) % 3] * u[(k + 2) % 3] - R[axis][(k + 2) % 3] * u[(k + 1) % 3]),
    )
    out[i] = { u, v, offset: 0 }
    if (skew) turn(2,-skew)
    rotations.set(b, R)
  }
  return out
}

export function handAnatomy(w, s, point) {
  const bones = [],
    joints = [],
    archJoints = [],
    muscles = []
  const live = extended(s)
  const rows = s.length >= 1114 && s[1062] >= 78
  table.sides.forEach(({ forearm, links, joints: source, arch, carpus }, side) => {
    const palm = links[15][0]
    const axes = rows ? source : source.map((a,i) => i === 1 ? [a[0],'wrist flexion',palm,...a.slice(3)] : a)
    const prefix = side ? 'Left ' : 'Right '
    const angles = axes.map((_, i) => rad * s[956 + 23 * side + i])
    const mid = [carpus.axis,'midcarpal flexion',palm,0,side?-1:1]
    const plane = rows
      ? planes(s, [...axes.slice(0,2),mid,...axes.slice(2)], [...angles.slice(0,2),s[1112+side],...angles.slice(2)])
      : planes(s, axes, angles)
    const midPlane = rows ? plane.splice(2,1)[0] : null
    const origin = (b) => b < 49 ? point(b, [0, 0, 0]) : Array.from(s.subarray(frameOffset(b),frameOffset(b)+3))
    function link(b, name, end, mass) {
      const a = origin(b)
      bones.push({
        id: 'link' + b,
        kind: 'bone',
        name: prefix + name,
        a,
        b: end,
        mass,
        length: Math.hypot(...end.map((x, i) => x - a[i])),
      })
    }
    link(side ? 9 : 3, 'forearm', origin(rows ? carpus.link : palm), forearm)
    if (rows) {
      link(carpus.link, 'proximal carpal row', origin(palm), carpus.mass)
      archJoints.push({id:'hinge'+carpus.axis, kind:'joint', name:prefix+mid[1], at:origin(palm),
        socket:'hinge', plane:midPlane, reach:0.05, angle:s[1112+side], rest:0,
        lo:carpus.limit[0], hi:carpus.limit[1]})
    }
    for (const [i, [b, mass]] of links.entries()) {
      // The palm ends at MCP III. Distal lengths include the fingertip pad.
      link(b, segment(i), i === 15 ? origin(links[3][0]) : point(b, [0, -frames[i].long, 0]),
        mass + (i === 15 && !rows ? carpus.mass : 0) + (i === 15 && !live ? arch[0].mass + arch[1].mass : 0))
    }
    if (live) {
      const cup = s.subarray(1063+2*side,1065+2*side)
      const turns = planes(s,arch.map(a=>[a.axis,a.name,a.link,0,side?-1:1,a.skew]),cup)
      arch.forEach(({axis,name,link:b,child,mass,limit:[lo,hi]}, i) => {
        link(b, name.replace(' cupping',''), origin(child), mass)
        archJoints.push({id:'hinge'+axis, kind:'joint', name:prefix+name, at:origin(b),
          socket:'hinge', plane:turns[i], reach:0.04, angle:cup[i], rest:0, lo, hi})
      })
    }
    axes.forEach(([j, name, b], i) => {
      joints.push({
        id: 'hinge' + j,
        kind: 'joint',
        name: prefix + name,
        at: origin(b),
        socket: 'hinge',
        plane: plane[i],
        reach: i < 3 ? 0.07 : 0.028,
        angle: angles[i],
        rest: 0,
        lo: rad * w.hand_range(side, i, 0),
        hi: rad * w.hand_range(side, i, 1),
      })
    })
    table.pulls.forEach(([name, fmax, path], i) => {
      // The bench and earlier studio builds expose the first 34 rows.
      // Each new intrinsic has a force record and two moving endpoints.
      const intrinsic = i === 34
      if (intrinsic && !(live && s[1067] === 35)) return
      const id = intrinsic ? 68 + side : 34 * side + i
      const o = intrinsic ? 1068 + 10 * side : 684 + 4 * id
      const line = (s[1062]===82 ? 1264 : 1193) + 37 * id
      const first = intrinsic ? o+4 : line+1
      const sites = Array.from({ length: intrinsic ? 2 : s[line] }, (_, j) =>
        Array.from(s.subarray(first + 3 * j, first + 3 * j + 3)),
      )
      const force = s[o + 1]
      const saddle = !!table.pulls[i][3]?.rest && sites.length===2
      muscles.push({
        id: 'pull' + id,
        kind: 'muscle',
        name: prefix + (saddle ? 'opponens pollicis' : name),
        joint: path.flatMap(j => rows && j === 1 ? [axes[1][1],mid[1]] : j < axes.length ? [axes[j][1]] : live ? [arch[j-axes.length].name] : []).join(', '),
        at: sites[0],
        mark: [0, 1],
        sites,
        drawn: false,
        why: saddle ? 'Estimated flexor retinaculum and first metacarpal attachments. One pull acts around both thumb base axes.' : intrinsic ? 'Estimated hamate and fifth metacarpal attachments. Their separation determines leverage.' : 'Approximate tendon route. Moment arms determine torque.',
        activation: s[o],
        force,
        fmax,
        force_share: force / fmax,
        fibre_ratio: s[o + 3],
      })
    })
  })
  // Preserve the two 23-axis blocks used by the forearm and hand readouts.
  joints.push(...archJoints)
  if (s.length >= 1246 && s[1062] === 82) {
    const origin = b => Array.from(s.subarray(frameOffset(b),frameOffset(b)+3))
    for (const side of [0,1]) {
      const prefix = side ? 'Left ' : 'Right ', clav=56+side, blade=58+side
      const elevation = prefix+'clavicle elevation', upward = prefix+'scapular upward rotation'
      for (const [b,child,part,mass,j,name,angle,lo,hi] of [
        [clav,blade,'clavicle',table.girdleMass,78+side,elevation,s[1138+side],-10,27],
        [blade,side?8:2,'scapula',table.bladeMass,80+side,upward,s[1164+side],-8,31],
      ]) {
        const a=origin(b),end=origin(child)
        bones.push({ id:'link'+b,kind:'bone',name:prefix+part,a,b:end,mass,
          length:Math.hypot(...end.map((x,i)=>x-a[i])) })
        joints.push({id:'hinge'+j,kind:'joint',name,at:a,socket:'hinge',
          plane:planes(s,[[j,name,b,0,side?1:-1]],[angle])[0],
          reach:.10,angle,rest:0,lo:lo*rad,hi:hi*rad})
      }
      const labels=['upper trapezius','pectoralis minor','serratus anterior, lower','rhomboid major']
      for (const [k,label] of labels.entries()) {
        const i=4*side+k, t=1166+10*i
        const sites=[Array.from(s.subarray(t+4,t+7)),Array.from(s.subarray(t+7,t+10))]
        muscles.push({id:'pull'+(70+i),kind:'muscle',name:prefix+label,
          joint:k ? elevation+', '+upward : elevation,
          at:sites[0],sites,mark:[0,1],drawn:false,activation:s[t],force:s[t+1],
          fmax:s[t+2],force_share:s[t+1]/s[t+2],fibre_ratio:s[t+3],
          why:'Estimated attachment sites on the trunk, clavicle and scapula.'})
      }
    }
  }
  const girdles = s[1062] === 82 ? [58,59].map(b => {
    const o = frameOffset(b)
    return [3,6,9].map(k => Array.from(s.subarray(o+k,o+k+3)))
  }) : null
  return { bones, joints, muscles, girdles }
}

// Links of the right and left hand: palm, 4 fingers of 3 bones and the thumb.
const LINKS = [[4, ...Array.from({ length: 15 }, (_, i) => 17 + i)], [33, ...Array.from({ length: 15 }, (_, i) => 34 + i)]]
export function handFrames(state) {
  const at = (b) => { const o = frameOffset(b), s = state; return new Matrix4().set(s[o + 3], s[o + 4], s[o + 5], s[o], s[o + 6], s[o + 7], s[o + 8], s[o + 1], s[o + 9], s[o + 10], s[o + 11], s[o + 2], 0, 0, 0, 1) }
  return LINKS.map((links,side) => {
    const bones = links.map(at)
    if (state.length>=1246 && state[1062]===82) {
      // Read interpolated link rotations, including the AC centre in
      // clavicle coordinates, directly from the two physical frames.
      const chest=at(1).invert(), clav=at(56+side), blade=at(58+side)
      const local=chest.clone().multiply(clav)
      const pivot=new Vector3().setFromMatrixPosition(local)
      const ac=new Vector3().setFromMatrixPosition(clav.invert().multiply(blade)).add(pivot)
      const axes=m=>[0,4,8,1,5,9,2,6,10].map(i=>m.elements[i])
      bones.girdle = { rotation:axes(local), elevation:state[1138+side], pivot:pivot.toArray(),
        blade:axes(chest.multiply(blade)), ac:ac.toArray() }
    }
    if (extended(state)) {
      // Remove each ray's scaled origin in palm coordinates. Its neutral
      // axes match the palm's, including for a mirrored hand.
      const inverse = bones[0].clone().invert()
      bones.arch = table.sides[side].arch.map(({link}) => {
        const ray = at(link)
        const p = new Vector3().setFromMatrixPosition(ray).applyMatrix4(inverse)
        return ray.multiply(new Matrix4().makeTranslation(-p.x,-p.y,-p.z))
      })
    }
    return bones
  })
}


// The rig and SDF both consume rest-space pivots in metres. Never infer
// a second shoulder pose from the elbow direction for a solved body.
export function shoulderFrames(fingers, rest) {
  if (!fingers?.[0]?.girdle || !fingers[1]?.girdle) return null
  return fingers.map(({girdle:g}) => ({
    ...g, pivot:g.pivot.map((x,k)=>x+rest[1][k]), ac:g.ac.map((x,k)=>x+rest[1][k])
  }))
}
