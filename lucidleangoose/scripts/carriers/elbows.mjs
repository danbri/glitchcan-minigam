// Degrees of flexion measured in the solved pose. A straight arm is zero.
export function elbowMotion(series, shoulder, elbow, wrist) {
  const angle = series.map(({joints:p}) => {
    let u2=0, v2=0, dot=0
    for (let k=0; k<3; k++) {
      const u=p[3*elbow+k]-p[3*shoulder+k], v=p[3*wrist+k]-p[3*elbow+k]
      u2 += u*u
      v2 += v*v
      dot += u*v
    }
    return 180/Math.PI * Math.acos(Math.max(-1,Math.min(1,dot/Math.sqrt(u2*v2))))
  }).sort((a,b)=>a-b)
  const q = f => +angle[Math.floor(angle.length*f)].toFixed(2)
  return { p05:q(.05), median:q(.5), p95:q(.95), under10:angle.filter(a=>a<10).length, frames:angle.length }
}
