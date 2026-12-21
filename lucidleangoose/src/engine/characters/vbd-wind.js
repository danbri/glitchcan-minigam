// Small padded wind markers. Each cell is a box split along its body
// diagonal. The two exposed ends receive half a panel of drag area.
export const rows=7,markers=16
export function streamer(){
  const points=[],fixed=[0,1,2,3],tets=[],materials=[],dragArea=[]
  const material={rho:120,mu:10000,lambda:16000,kd:.00012}
  for(let j=0;j<=rows;j++){
    for(const z of [-.022,.022])for(const x of [-.06,.06]){
      points.push([x,-.56*j/rows,z])
      dragArea.push(.12*.56*.19/(4*rows)*(j===0||j===rows ? .5 : 1))
    }
    if(j===rows)break
    for(const [a,b] of [[1,3],[3,2],[2,6],[6,4],[4,5],[5,1]]){
      tets.push([0,a,b,7].map(k=>4*j+k))
      materials.push(material)
    }
  }
  return {points,fixed,tets,materials,dragArea}
}

export function anchor(i){
  const x=((i%8)-3.5)*.275
  return [x,(i<8 ? .67 : -.08)+.075*x*x,i<8 ? -.26 : .26]
}

// One-dimensional Perlin noise on arbitrary signed world coordinates.
// The seed fixes the field, never the response of the markers.
function gradient(n,seed){
  let x=Math.imul(n+seed,0x9e3779b1)
  x=Math.imul(x^(x>>>16),0x85ebca6b)
  return (x^(x>>>13))<0?-1:1
}
function noise(q,seed){
  const i=Math.floor(q),t=q-i,u=t*t*t*(10+t*(6*t-15))
  return 2*((1-u)*t*gradient(i,seed)+u*(t-1)*gradient(i+1,seed))
}

// Air velocity at each anchor in m/s. Two eddy lengths plus a small
// lateral component. Speeds are examples at the installation height.
export function airAt([x,y,z],travel,speed){
  const s=(.48*x-.877*z)-travel
  const gust=.24*noise(s/4+.31*y+1.1,17)+.12*noise(s/1.7-.7*x+4.7,39)
  const side=.14*noise(s/2+x+.5,43)
  return [speed*(.48*(1+gust)+.877*side),speed*.07*noise(s/3-y,93),speed*(-.877*(1+gust)+.48*side)]
}

// Use different effective exposed areas for equal-mass padded strips.
// These are explicit drag variants, independent of the wind seed.
const exposure=[.6,1.35,.96,.79,1.18,.68,1.24,.92,1.13,.72,1.32,.87,.64,1.16,.96,1.28]

// A finite rise in wind speed after a user action. Move the field by
// integrated airflow, retaining its phase on a change or reversal.
export function windState(){
  let speed=0,travel=0
  const positions=Array.from({length:markers},(_,i)=>anchor(i))
  return function advance(goal,dt){
    speed+=(goal-speed)*(1-Math.exp(-dt/.28))
    travel+=speed*dt
    return positions.map((p,i)=>({wind:airAt(p,travel,speed),dragScale:exposure[i]}))
  }
}
