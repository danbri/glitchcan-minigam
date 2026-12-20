// Street level is y=0. The up escalator reaches the plaza travelling along +Z.
export const station={down:-2.59,up:-4.31,landing:-15.5,end:-20.5,slope:.52}

export function paving(g){
  const {up,down,landing,end,slope}=station
  const mid=(up+down)/2,half=(down-up)/2,left=up-half,right=down+half
  const steel='#a4acb0',iron='#273241',rubber='#171e27',navy='#102969',gold='#ffd349'
  const box=(x,y,z,w,h,d,c,m)=>g.box([x,y,z],[w,h,d],c,0,m)
  function quad(a,b,c,d,color,m){
    g.tri(a,b,c,color,m)
    g.tri(a,c,d,color,m)
  }
  function slab(x0,x1,z0,z1){
    box((x0+x1)/2,-.126,(z0+z1)/2,x1-x0,.25,z1-z0,'#9b9c98','paving')
  }
  slab(-63,63,landing,63)
  slab(-63,63,-63,end)
  slab(-63,left,end,landing)
  slab(right,63,end,landing)

  // The opening continues under the rear lip. The floor of the recess is
  // below the last moving step, with room above it for a standing rider.
  const rear=end-2.2,depth=landing-rear,centre=(landing+rear)/2
  for(const side of [-1,1]){
    const x=mid+side*(2*half+.09)
    box(x,-2.05,centre,.18,3.6,depth,'#394e5e')
    box(x+side*2.1,.009,(landing+end)/2,4.36,.018,landing-end,'#515e69')
  }
  box(mid,-3.9,centre,right-left,.2,depth,rubber)
  box(mid,-2.05,rear-.1,right-left+.36,3.6,.2,'#0b121b')
  box(mid,-2.05,landing+.09,right-left,3.6,.18,iron)
  box(mid,1.0,end-.16,9.8,2.56,.32,'#152732')
  box(mid,1.93,end+.01,9.8,.047,.039,'#ffe6bd','glow')
  for(let i=-5;i<=5;i++)box(mid+i*.86,1,end+.015,.049,1.84,.046,'#768d98','metal')

  // Each moving step has a level tread, a yellow nosing and a vertical
  // riser. The vertex shader advances all three by the same 0–0.4 m offset.
  const pitch=.4,rise=pitch*slope
  for(const direction of ['down','up']){
    const x=station[direction],l=x-.766,r=x+.766
    box(x,.008,landing+.4,1.53,.016,.8,'#778994','metal')
    box(x,.018,landing+.035,1.53,.008,.07,gold)
    for(let j=-9;j<=9;j++)box(x+j*.072,.018,landing+.43,.009,.004,.65,iron)
    for(let i=0;i<14;i++){
      const front=landing-i*pitch,back=front-pitch,y=-(i+.5)*rise
      const band=(a,b,color)=>quad([l,y,a],[r,y,a],[r,y,b],[l,y,b],color,direction)
      band(front,back+.034,'#778995')
      band(back+.034,back,gold)
      quad([r,y-rise,back],[l,y-rise,back],[l,y,back],[r,y,back],'#263647',direction)
      for(let j=-8;j<=8;j++){
        const u=x+.086*j
        quad([u-.006,y+.002,front],[u+.006,y+.002,front],[u+.006,y+.002,back+.034],
          [u-.006,y+.002,back+.034],'#465862',direction)
      }
    }
  }

  // Metal skirts, illuminated balustrades and handrails follow the incline.
  // The short flat section above each comb is part of the same profile.
  function rail(x,y,w,h,color,m='metal'){
    const face=(z,dy)=>[[x-w/2,y+dy,z],[x+w/2,y+dy,z],[x+w/2,y+dy+h,z],[x-w/2,y+dy+h,z]]
    const a=face(landing,0),b=face(end,(end-landing)*slope)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      quad(a[j],a[i],b[i],b[j],color,m)
    }
    quad(b[3],b[2],b[1],b[0],color,m)
    box(x,y+h/2,landing+.4,w,h,.8,color,m)
  }
  for(const x of [left,mid,right]){
    rail(x,-.34,.24,.54,'#657a87')
    rail(x,.2,.155,.62,'#6a96a4','glass')
    rail(x,.82,.167,.034,'#fff2c6','glow')
    rail(x,.854,.212,.065,steel)
    rail(x,.919,.15,.082,rubber,'matte')
    box(x,.48,landing+.814,.24,.94,.09,steel,'metal')
    box(x,.947,landing+.854,.15,.085,.12,rubber)
  }
  // Fixed rails keep the two outside edges guarded at street height.
  for(const side of [-1,1]){
    const x=mid+side*(2*half+.24),length=landing-end
    for(let i=0;i<=5;i++)box(x,.535,landing-i*length/5,.071,1.07,.071,steel,'metal')
    for(const y of [.18,.56,1.04])box(x,y,(landing+end)/2,.075,.069,length+.07,steel,'metal')
  }

  // Suspended direction boards face the approach. Riders see the reverse.
  const z=landing+.5
  for(const side of [-1,1])box(mid+side*1.52,3.45,z,.049,1.68,.055,steel,'metal')
  box(mid,2.59,z,3.57,.53,.153,iron)
  for(const [x,text,color,back] of [[up,'↑  Exit only',gold,rubber],[down,'↓  Jubilee line','#ffffff',navy]]){
    g.sign([x,2.59,z+.08],1.71,.43,text,color,back)
    g.sign([x,2.59,z-.08],1.71,.43,x===up?'Way out  ↑':'Jubilee line',color,back,Math.PI)
  }
  for(const x of [left,right]){
    const u=landing+.862
    box(x,.66,u,.2,.22,.02,rubber)
    if(x===left){
      box(x,.66,u+.015,.162,.151,.014,'#e12f43','glow')
      box(x,.66,u+.025,.126,.031,.009,'#ffffff','glow')
    }else{
      const c='#59ffc2'
      box(x,.685,u+.015,.045,.098,.014,c,'glow')
      g.tri([x+.079,.654,u+.024],[x-.079,.654,u+.024],[x,.573,u+.024],c,'glow')
    }
  }
}
