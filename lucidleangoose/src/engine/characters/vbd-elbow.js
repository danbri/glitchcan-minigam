import {spindle} from './vbd-spindle.js'

// Two independent volumes. Each has a tendon core, a fibre field and
// an outer fat layer. Distances in metres, masses in kg, angles in rad.
export function elbow({layers=10,sides=8}={}){
  const unit=spindle({layers,sides,load:0})
  const {row,tip}=unit,n=unit.points.length
  const points=[],fixed=[],tets=[],materials=[],kinds=[]
  for(const [index,centre] of [.044,-.034].entries()){
    const base=index*n
    for(const [x,y,z] of unit.points)points.push([centre+.71*x,y+.203,.8*z])
    for(const j of unit.fixed)fixed.push(base+j)
    for(const tet of unit.tets)tets.push(tet.map(i=>base+i))
    for(const m of unit.materials)materials.push(m.strength?{...m,strength:85000}:m)
    kinds.push(...unit.kinds)
  }
  const hinge={pivot:[0,0,0],angle:-1,lower:-1.57,upper:.72,length:.248,mass:.12,
    offset:.048,drag:.024,first:tip,count:sides+1,
    extensor:{first:n+tip,radius:.026,reference:-.55,split:unit.tets.length,shaft:.013}}
  return {points,fixed,tets,materials,kinds,tip,row,layers,sides,hinge}
}

// Guide for a kinematic ball on a 200 mm track around the pivot.
// Its motion is an environment input. The beam is free to lose contact.
export function obstacle(degrees){
  if(degrees==null)return [0,0,0,0]
  const a=degrees*Math.PI/180
  return [.2*Math.sin(a),-.2*Math.cos(a),0,.036]
}

// One test sweep. Advance, hold for a second and retract. The feedback
// controller sees only the resulting forces, never this clock or path.
export function sweep(tick,travel=54){
  const u=Math.max(0,Math.min(1,(tick+1)/travel,(2*travel+119-tick)/travel))
  return obstacle(108-57*u*u*(3-2*u))
}

// The toss specifies initial conditions only. Illustrative restitution
// coefficients for this fixture, without air drag, spin or compliance.
export function toss(kind='tennis',outward=0){
  if(kind==='volley')return {position:[.231,.184,0],velocity:[-.16+outward,-1.25,0],
    radius:.105,mass:.270,restitution:.70}
  if(kind==='tennis')return {position:[.244,.195,0],velocity:[-.52+outward,-1.32,0],
    radius:.0335,mass:.057,restitution:.75}
  throw Error('Unknown ball')
}
