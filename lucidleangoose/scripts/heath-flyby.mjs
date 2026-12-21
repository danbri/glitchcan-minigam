// Short silhouettes for the plaza perception test. Anatomical +X is
// forward. The scene shader banks the wings and turns the flight frame.
export function drone(g){
  const box=(p,s,c)=>g.box(p,s,c,0,'gull')
  box([0,0,0],[.3,.113,.17],'#283741')
  box([0,.055,0],[.27,.087,.15],'#edab48')
  box([.131,-.043,0],[.062,.083,.092],'#a9f5ff')
  for(const x of [-.12,.12]){
    box([x,0,0],[.03,.025,.48],'#293130')
    for(const z of [-.24,.24]){
      g.cylinder([x,.021,z],.085,.051,'#3d5458',14,'gull')
      g.cylinder([x,.049,z],.066,.008,'#81cfc0',14,'gull')
    }
  }
}
export function dragon(g){
  const skin='#213c3e',bone='#b5855b',sail='#9c4936'
  const tri=(a,b,c,tint=skin)=>g.tri(a,b,c,tint,'gull')
  const ridge=[[-1.81,-.04,.002],[-1.37,-.14,.043],[-.88,-.12,.086],[-.5,0,.164],
    [-.15,.04,.21],[.12,.05,.182],[.32,.06,.117],[.57,.144,.082],[.74,.222,.09],
    [.84,.235,.126],[.96,.203,.115],[1.16,.165,.07],[1.18,.167,.001]]
  const ring=([x,y,r],k)=>[x,y+r*Math.cos(k*.785398),r*.87*Math.sin(k*.785398)]
  for(let j=1;j<ridge.length;j++){
    const a=ridge[j-1],b=ridge[j]
    for(let k=0;k<8;k++){
      const c=k>=3&&k<=4?bone:skin
      tri(ring(a,k),ring(b,k+1),ring(b,k),c)
      tri(ring(a,k),ring(a,k+1),ring(b,k+1),c)
    }
    if(j>1&&j<10)tri(ring(a,0),ring(b,0),[a[0]-.09,a[1]+1.65*a[2],0],bone)
  }
  for(const s of [-1,1]){
    g.oval([.946,.236,s*.092],[.039,.021,.018],'#ffcc59','gull')
    tri([.78,.235,s*.08],[.91,.31,s*.061],[.45,.47,s*.176],bone)
    const wrist=[.33,.34,s*.78],elbow=[-.21,.21,s*.42],root=[.14,.12,s*.092]
    const fan=[[.39,.53,s*1.7],[.12,.37,s*1.46],[-.49,.16,s*1.46],[-.52,.17,s*1.18],[-.94,.02,s*1.06],[-.76,.12,s*.69],[-.94,.03,s*.38],[-.54,.08,s*.075],elbow,root]
    tri(wrist,elbow,root)
    for(let k=1;k<fan.length;k++){
      tri(wrist,fan[k-1],fan[k],k>7?skin:k%2?sail:'#74332b')
      const [x,y,z]=fan[k-1]
      if(k%2)tri([wrist[0]-.04,wrist[1]+.018,wrist[2]],wrist,[x,y+.018,z],bone)
    }
    for(const x of [-.44,.06]){
      const leg=[x,-.21,s*.21]
      tri([x+.22,.04,s*.1],[x-.09,.01,s*.12],leg)
      tri(leg,[x+.075,-.16,s*.2],[x-.34,-.22,s*.21])
    }
  }
}
