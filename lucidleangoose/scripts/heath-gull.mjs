// Adult herring gull in a glide. Local metres, bill toward +X, span along Z.
// The wrist lies at |z|=.335. Leave the inner .06 m with the body when flapping.
export function gull(g) {
  const white='#fbfbf5', pearl='#e9edf0', silver='#bfcad4', slate='#9daebb'
  const black='#222733', charcoal='#36404c', gold='#efac2c'
  const tri=(a,b,c,col)=>g.tri(a,b,c,col,'gull')
  const quad=(a,b,c,d,col)=>{
    tri(a,b,c,col)
    tri(a,c,d,col)
  }

  // Cross sections [x, centre height, vertical radius, lateral radius].
  function loft(rows,n,colour) {
    const ring=([x,y,h,w])=>Array.from({length:n},(_,i)=>{
      const angle=i*2*Math.PI/n
      return [x,y+h*Math.cos(angle),w*Math.sin(angle)]
    })
    let a=ring(rows[0])
    for(let j=1;j<rows.length;j++) {
      const b=ring(rows[j])
      for(let i=0;i<n;i++) {
        const k=(i+1)%n,c=colour(j,Math.cos((i+.5)*2*Math.PI/n))
        if(rows[j-1][2])tri(a[i],a[k],b[k],c)
        if(rows[j][2])tri(a[i],b[k],b[i],c)
      }
      a=b
    }
  }
  loft([
    [-.186,.009,0,0],[-.153,.008,.022,.035],[-.103,.003,.045,.055],
    [-.044,0,.059,.068],[.025,0,.067,.072],[.074,0,.064,.064],
    [.115,.008,.051,.049],[.144,.023,.039,.037],[.165,.036,.041,.039],
    [.187,.041,.044,.042],[.206,.041,.038,.037],[.221,.039,.026,.027],
    [.231,.038,0,0]
  ],12,(j,t)=>j>1&&j<7&&t>.42?silver:t<-.7?pearl:white)
  loft([
    [.211,.04,.014,.018],[.23,.04,.013,.014],[.257,.038,.009,.01],
    [.268,.036,.011,.009],[.275,.034,.01,.007],[.281,.028,.006,.005],[.285,.025,0,0]
  ],8,(j,t)=>j===4&&t<-.3?'#d9431d':t<0?gold:'#ffd253')

  for(const s of [-1,1]) {
    // The mirrored wing must keep its dorsal normals on top.
    const sheet=(a,b,c,d,col)=>s>0?quad(a,b,c,d,col):quad(d,c,b,a,col)
    const face=(a,b,c,col)=>s>0?tri(a,b,c,col):tri(c,b,a,col)
    function disc(x,y,z,r,col,n=8) {
      const p=a=>[x+r*Math.cos(a),y+r*Math.sin(a),s*z]
      for(let i=0;i<n;i++)face([x,y,s*z],p(i*2*Math.PI/n),p((i+1)*2*Math.PI/n),col)
    }
    disc(.193,.049,.042,.008,'#c97936',10)
    disc(.193,.049,.0425,.0063,'#ffe39e',10)
    disc(.194,.049,.043,.0044,'#151b21')
    disc(.195,.051,.0435,.00135,white,5)
    face([.231,.043,.014*s],[.244,.044,.012*s],[.238,.046,.013*s],charcoal)

    // The rounded leading edge thickens inboard. The upper surface sweeps
    // from a grey mantle to charcoal primaries. The trailing edge is white.
    const foil=[[0,0],[.07,.61],[.28,1],[.64,.67],[.88,.19],
      [1,-.07],[.88,-.035],[.58,-.15],[.21,-.38],[.056,-.32]]
    const station=([z,front,rear,y,thick])=>foil.map(([u,t])=>
      [front+(rear-front)*u,y+thick*t,s*z])
    const sections=[
      [.03,.105,-.125,.012,.034],[.089,.087,-.135,.026,.031],
      [.153,.071,-.142,.046,.027],[.21,.075,-.139,.06,.024],
      [.282,.103,-.106,.079,.021],[.335,.114,-.078,.082,.018],
      [.392,.097,-.073,.068,.016],[.447,.073,-.081,.05,.013],
      [.492,.041,-.095,.033,.009],[.514,.023,-.098,.026,.006]
    ]
    let a=station(sections[0])
    for(let j=1;j<sections.length;j++) {
      const b=station(sections[j])
      for(let i=0;i<foil.length;i++) {
        const k=(i+1)%foil.length
        let c=i>=6?pearl:i>=4?white:i===3?slate:silver
        if(j>=8&&i>=1&&i<=6)c=j===8?slate:charcoal
        sheet(a[i],a[k],b[k],b[i],c)
      }
      a=b
    }
    for(let i=2;i<a.length;i++)face(a[0],a[i-1],a[i],charcoal)

    // Each outer primary has a shallow ridge and a separate white tip.
    // Adjacent vanes overlap at the wrist and separate near their ends.
    const tips=[[-.095,.65],[-.116,.635],[-.13,.613],[-.14,.586],
      [-.146,.559],[-.144,.532],[-.134,.506],[-.117,.482]]
    tips.forEach(([endX,endZ],i)=>{
      const startX=.042-.018*i, startZ=.487-.006*i
      const vane=(t,w)=>{
        const x=startX+(endX-startX)*t+.013*t*(1-t)
        const y=.035+.0021*i-.335*(endZ-startZ)*t+.024*t*t*Math.max(0,1-i*.18)
        const z=startZ+(endZ-startZ)*t
        return [[x+w,y,s*z],[x,y+.003,s*z],[x-w,y,s*z]]
      }
      let a=vane(0,.015)
      for(const [t,w] of [[.48,.016],[i<2?.79:.91,.01],[.976,.005],[1,.001]]) {
        const b=vane(t,w)
        const c=t>.92&&i<6?white:i%2?black:charcoal
        sheet(a[0],a[1],b[1],b[0],c)
        sheet(a[1],a[2],b[2],b[1],c)
        a=b
      }
    })

    // Tucked pink legs and folded webs under the white tail fan.
    const ankle=[-.202,-.02,s*.027], rose='#c0877e'
    for(const d of [-1,1]) {
      const knee=[-.086,-.024,s*(.029+d*.009)]
      face(knee,ankle,[-.113,-.034,s*.03],rose)
      face(ankle,[-.239,-.015,s*(.03+d*.013)],[-.245,-.018,s*.03],rose)
    }
  }

  // A low fan of overlapping rectrices, with a slightly rounded silhouette.
  for(let i=-5;i<=5;i++) {
    const width=.013, z=i*.0135, x=-.275+.00083*i*i
    const root=[-.109,.009,i*.006]
    const ridge=[-.225,.013-.00017*i*i,z*.88]
    const left=[x+.012,.007,z-width], right=[x+.012,.007,z+width]
    const end=[x,.008,z]
    const c=i%2?pearl:white
    tri(root,ridge,[-.185,.006,z*.72+width],c)
    tri(root,[-.185,.006,z*.72-width],ridge,c)
    quad([-.185,.006,z*.72-width],left,end,ridge,c)
    quad(ridge,end,right,[-.185,.006,z*.72+width],c)
  }
}
