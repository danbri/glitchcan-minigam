// The platform makes the contact plane visible. Its lamps show measured
// support under the simulated pad centres. It exerts no force on the rig.
import { PerspectiveCamera, Scene } from 'three'
import { fieldStage } from '../src/engine/field-gpu.js'
import { implicit } from '../src/engine/implicit.js'

function disc(radius, bottom, thickness, color, emit = 0) {
  return { type:'cylinder', params:{ r:radius, start:[0,0,0], end:[0,thickness,0] },
    transform:{ translate:[0,bottom,0] }, material:{ color, emit } }
}
function instrument(title, children) {
  return implicit({ title, version:'2.0', fieldVersion:1, root:{type:'union', children} })
}

export async function forcePlate(canvas, actor, weight, onError) {
  const stage = await fieldStage(canvas, onError, { onLost:onError })
  const scene = new Scene()
  const camera = new PerspectiveCamera(28, canvas.width / canvas.height, .035, 80)
  const world = { scene, character:true, time:0, crumble:{ yaw:0, fieldProgram:actor.program, height:1.5 } }
  const base = instrument('Balance table', [
    disc(1.16,-.136,.061,[.041,.073,.089]),
    disc(1.19,-.08,.014,[.79,.405,.16],.12),
    disc(1.19,-.066,.056,[.082,.15,.18]),
    disc(1.18,-.012,.009,[.48,.53,.48]),
    disc(1.15,-.011,.011,[.126,.225,.24])
  ])
  base.position.z = .09
  scene.add(base,actor,weight)
  const lamps = Array.from({length:4}, () => {
    const lamp = instrument('Loaded pad', [
      disc(.15,.001,.006,[.06,.85,.66],.42),
      disc(.129,.005,.005,[.064,.193,.178])
    ])
    scene.add(lamp)
    return lamp
  })
  return async (pose, azimuth, elevation, detail) => {
    const az = azimuth * Math.PI/180, tilt = elevation * Math.PI/180
    const [x,y,z,d] = detail === 'hand' ? [-.27,.75,.86,1.56] :
      detail === 'base' ? [0,.13,.09,3.5] : [0,.63,.09,4.98]
    camera.position.set(x+d*Math.sin(az)*Math.cos(tilt),y+d*Math.sin(tilt),z+d*Math.cos(az)*Math.cos(tilt))
    camera.lookAt(x,y,z)
    actor.setChannels(pose.channels)
    weight.visible = !!pose.parcel
    if (pose.parcel) weight.position.fromArray(pose.parcel.centre)
    for (let i=0;i<4;i++) {
      const pad = pose.pads[i]
      lamps[i].position.set(pad.x,0,pad.z)
      lamps[i].visible = pad.n > 355*9.81*.01
    }
    stage.render(world,camera)
    while (stage.pending) await new Promise(resolve => requestAnimationFrame(resolve))
  }
}
