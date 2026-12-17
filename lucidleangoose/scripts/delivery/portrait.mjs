// Camera offsets from the solved head origin, in dock space, then
// vertical field of view in degrees. Stage turns the actor through 90°.
export const angles={
  front:[.95,.03,.05,35],
  three:[.87,.10,.489,34],
  turn:[1.12,.08,-.34,33],
  reverse:[.64,.24,-.88,33]
}

export function portrait(camera,game,view=angles.three){
  const [x,y,z]=game.ape.sim.headFrame.origin
  const [dx,dy,dz,fov]=view
  camera.position.set(z+dx,y+.23+dy,-x+dz)
  camera.lookAt(z+.035,y+.23,-x)
  camera.fov=Math.max(fov,2*Math.atan(.31/camera.aspect)*180/Math.PI)
  camera.updateProjectionMatrix()
}
