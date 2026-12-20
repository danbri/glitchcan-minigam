// A street-scale interpretation of the Jubilee line entrance and the plaza.
// The skyline uses forced perspective. The tower has the 210:25 shaft/crown
// ratio from worlds/london.js. Colours and fittings follow wharf-detail.js.
export function wharf(g) {
  const { PI, sin, cos, floor } = Math
  const steel = '#a4acb0', iron = '#273241', white = '#e1e0d3', stone = '#acaba2'
  let seed = 17719
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const pick = a => a[floor(rand()*a.length)]
  const box = (x,y,z,w,h,d,c,m='matte',yaw=0) => g.box([x,y,z],[w,h,d],c,yaw,m)
  const post = (x,z,y,r,h,c,m='metal') => g.cylinder([x,y,z],r,h,c,12,m)
  function quad(a,b,c,d,col,m='matte') {
    g.tri(a,b,c,col,m)
    g.tri(a,c,d,col,m)
  }

  // Continuous strips keep the mullions and spandrels fine at a distance.
  function office(x,z,w,h,d,rows,tint,ribs,crown=false) {
    box(x,h/2,z,w,h,d,tint,'glass')
    const bay = h/rows
    const f = z+d/2, side = x<0 ? 1 : -1
    for (let i=1; i<=rows; i++) {
      const y = i*bay, band = i%9 === 0 ? bay*.42 : bay*.23
      const col = i%9 === 0 ? iron : ribs
      quad([x-w/2,y-band,f+.015],[x+w/2,y-band,f+.015],[x+w/2,y,f+.015],[x-w/2,y,f+.015],col,'metal')
      const u = x+side*(w/2+.015)
      quad([u,y-band,f],[u,y-band,f-d],[u,y,f-d],[u,y,f],col,'metal')
      for (let j=0;j<3;j++) {
        const left = x+w*((4*j+floor(rand()*3))/12-.5), right = left+w/6
        const a = y-bay*.94, b = y-bay*rand()*.4-band
        quad([left,a,f+.008],[right,a,f+.008],[right,b,f+.008],[left,b,f+.008],
          pick(['#58869c','#8aaaba','#abc2c6','#3c657c','#e4d3ad']),'glass')
      }
    }
    const n = crown ? 14 : 9
    for (let i=0;i<=n;i++) {
      const size = (i%n===0 ? .047 : .012)*w
      box(x+w*(i/n-.5),h/2,f+.04,size,h,.07,ribs,'metal')
      box(x+side*(w/2+.04),h/2,z+d*(i/n-.5),.07,h,size,ribs,'metal')
    }
    box(x,h+.02,z,w+.15,.14,d+.15,ribs,'metal')
    if (!crown) {
      box(x,h+.27,z,w*.69,.48,d*.78,steel,'metal')
      return
    }
    const tip = [x,h*235/210,z]
    const corners = [[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>[x+a*w/2,h+.09,z+b*d/2])
    for (let i=0;i<4;i++) {
      const a=corners[(i+1)%4], b=corners[i]
      for (let k=0;k<12;k++) {
        const p = t => a.map((v,j)=>v+(b[j]-v)*t/12)
        g.tri(p(k),p(k+1),tip,k===0 || k===11 ? '#dae5e1' : i===0 ? '#839db1' : '#49617b','metal')
      }
    }
    post(x,z,tip[1]+.07,.071,.18,'#fc4a32','glow')
  }
  office(-14,-62,4.72,15.8,4.72,40,'#456782','#bdced2',true)
  for (const [i,[x,z,w,h,d,rows]] of [
    [-41,-48,13,27,9,27],[-30,-53,6,20,7,28],[-22,-54,5,12,6,23],
    [-17,-77,9,14,8,30],[-4,-72,7,19,6,38],[4,-55,8,13,6,21],
    [11,-62,5,24,7,39],[23,-56,12,32,10,33],[9,-33,9,10,8,7],
    [-20,-33,11,9,7,8],[-5,-41,20,5.7,8,4],[1,47,34,24,9,10]
  ].entries()) office(x,z,w,h,d,rows,['#416982','#6c9ba7','#375572'][i%3],i%2 ? '#95afbc' : '#516778')

  // A swept, glazed barrel vault. The steel ribs tuck down into the quay.
  const sx = -3.45, front = -14.6
  function arc(i,t,offset=0) {
    const a = PI*i/26
    return [sx-(6.55+offset)*cos(a), .15+(4.55+offset)*sin(a)-.17*t-.017*t*t, front-t+.96*sin(a)]
  }
  for (let i=0;i<26;i++) {
    for (let j=0;j<9;j++) {
      const t=j*1.4, next=t+1.4
      quad(arc(i,t),arc(i+1,t),arc(i+1,next),arc(i,next),pick(['#457189','#537f92','#5b8ca0']),'glass')
      quad(arc(i,t,-.11),arc(i+1,t,-.11),arc(i+1,t+.1,-.11),arc(i,t+.1,-.11),steel,'metal')
      quad(arc(i,t,-.11),arc(i+1,t,-.11),arc(i+1,t,.06),arc(i,t,.06),j ? '#9cb5bd' : white,'metal')
      quad(arc(i,t,-.04),arc(i+.046,t,-.04),arc(i+.046,next,-.04),arc(i,next,-.04),
        i%6===4 ? '#ffe6b3' : steel,i%6===4 ? 'glow' : 'metal')
    }
    quad(arc(i,0,.07),arc(i+1,0,.07),arc(i+1,.32,.07),arc(i,.32,.07),steel,'metal')
    quad(arc(i,.06,-.2),arc(i+1,.06,-.2),arc(i+1,.06,-.11),arc(i,.06,-.11),iron,'metal')
  }
  // The two escalators and their cutout share the dimensions in heath-station.
  for (const s of [-1,1]) {
    box(sx+s*6.38,.53,-19.4,.52,1.06,10,stone)
    box(sx+s*6.38,1.09,-19.4,.59,.1,10,steel,'metal')
  }

  // Roundel and the Six Public Clocks, all facing the pedestrian approach.
  function ring(x,y,z,r,bore,col) {
    const p=(i,a)=>[x+sin(i*PI/20)*a,y+cos(i*PI/20)*a,z]
    for (let i=0;i<40;i++) {
      if (bore) quad(p(i,r),p(i,bore),p(i+1,bore),p(i+1,r),col)
      else g.tri(p(i,r),[x,y,z],p(i+1,r),col)
    }
  }
  const rx=sx+4.75
  post(rx,-12.44,1.78,.071,3.56,iron)
  ring(rx,3.53,-12.34,1.06,.74,'#e52833')
  box(rx,3.53,-12.29,3.45,.52,.078,'#102969')
  g.sign([rx,3.53,-12.24],3.4,.49,'CANARY WHARF','#ffffff','#102969')
  for (let i=0;i<6;i++) {
    const x=i<3 ? 4.43+i*2.75 : 3.59+(i-3)*3.17
    const z=i<3 ? -11.7 : -15.4
    post(x,z,1.39,.081,2.78,iron)
    post(x,z,.09,.18,.18,iron)
    const y=2.83
    ring(x,y,z,.61,0,iron)
    ring(x,y,z+.013,.542,0,'#f5f2e8')
    const hand=(t,l,w,d)=>{
      const a=t*PI/6, p=(s,v)=>[x+s*sin(a)+v*cos(a),y+s*cos(a)-v*sin(a),z+d]
      quad(p(-.074,-w),p(-.074,w),p(l,w),p(l,-w),iron)
    }
    hand(10.18,.313,.029,.04)
    hand(2.2,.435,.02,.05)
    for (let k=0;k<12;k++) {
      const u=k*PI/6
      box(x+.476*sin(u),y+.476*cos(u),z+.025,.04,.04,.012,iron)
    }
  }

  // Double-height shops below a curtain wall. All doors and canopies are
  // recessed behind the outer line of trees so the long view stays open.
  for (const side of [-1,1]) {
    const yaw=-side*PI/2
    const at=(p,y,z)=>[side*(14.7-p),y,z]
    function local(p,y,z,w,h,d,col,m='matte') {
      g.box(at(p,y,z),[w,h,d],col,yaw,m)
    }
    local(-4.1,12.7,-2,55,25.4,8.2,'#436277','glass')
    local(.6,4.27,-2,55,.43,1.36,stone)
    local(1.75,3.91,-2,55,.12,3.6,iron,'metal')
    local(3.51,4.02,-2,55,.22,.13,steel,'metal')
    local(3.52,3.87,-2,55,.045,.15,'#fff3d1','glow')
    // The inner face is always visible from the plaza.
    function pane(p,y,z,w,h,col,m) {
      const u=side*w/2
      quad(at(p,y,z-u),at(p,y,z+u),at(p,y+h,z+u),at(p,y+h,z-u),col,m)
    }
    for (let i=0;i<7;i++) {
      const y=4.49+2.98*i
      local(.066,y,-2,55,.32,.18,'#839ba4','metal')
      local(.11,y+.19,-2,55,.06,.19,white,'metal')
      for (let k=0;k<32;k++) {
        const z=-28.64+1.71875*k
        pane(.037,y+.2,z,1.719,2.61,pick(['#41617a','#416e86','#5f899d','#537f92','#487289']),'glass')
        if (rand()<.48) pane(.048,y+2.44,z,1.69,.37,pick([iron,'#a2bab9','#efd4ad']),'matte')
      }
    }
    for(let k=0;k<=32;k++) {
      const z=-29.5+k*1.71875
      local(.15,14.95,z,k%4 ? .061 : .25,20.86,.23,k%4 ? '#9bb6c0' : stone,'metal')
      if (k%4===0) {
        local(2.33,1.92,z,.54,3.84,.58,stone)
        local(2.33,.26,z,.6,.52,.64,iron)
        local(2.33,3.7,z,.67,.22,.73,steel,'metal')
      }
    }
    const shops=side<0 ? ['DOCKSIDE','JUBILEE','CAFE','BOOKS'] : ['MARKET','CABOT','BAKERY','STUDIO']
    for (let k=0;k<8;k++) {
      const z=-26.0625+6.875*k
      const warm = k%3===0
      local(.056,1.69,z,6.83,3.37,.1,warm ? '#68463a' : '#1c3445','glass')
      local(.2,3.36,z,6.85,.73,.25,warm ? '#70312a' : iron)
      local(.21,.16,z,6.85,.32,.22,iron)
      if (k>=1 && k<=4) g.sign(at(.34,3.36,z),3.18,.52,shops[k-1],'#fff2db',warm ? '#70312a' : iron,yaw)
      for (let j=-3;j<=3;j++) {
        local(.25,1.61,z+j*1.09,.062,2.87,.14,steel,'metal')
        if (j===3) continue
        const u=z+(j+.5)*1.09
        pane(.15,.34,u,1.055,2.62,
          warm ? pick(['#b98b65','#a3785e','#71534b']) : pick(['#254355','#346079','#2f5168']),'glass')
        local(.23,2.68,u,.73,.045,.063,warm ? '#ffcb83' : '#9ebbbc','glow')
        local(.25,1.17,u,1.08,.032,.03,steel,'metal')
        if(j===-1||j===0) {
          local(.365,1.21,z+(j+.5)*.35,.035,.75,.06,white,'metal')
        } else if(warm) {
          for (let l=0;l<3;l++) {
            local(.3,.65+l*.47,u,1,.056,.17,iron)
            for (let v=-1;v<2;v++) {
              const height=.09+rand()*.29
              local(.26,.69+l*.47+height/2,u+.3*v,.15,height,.09,pick(['#6b4437','#fff0c7','#704637','#df9c53']))
            }
          }
        }
      }
    }
  }

  // Plinths, slatted seats, plane trees and paired lamps.
  const leaves = ['#729743','#739645','#89a649','#537a39','#99b55b','#627f37']
  function tree(x,z,h) {
    box(x,.25,z,1.58,.5,2.68,'#5d6e73')
    box(x,.524,z,1.63,.072,2.73,'#c8c4af')
    box(x,.57,z,1.4,.03,2.49,'#493e33')
    post(x,z,h*.31,.134,h*.58,'#6d5743','matte')
    for(let i=0;i<7;i++) {
      const a=i*2.4, s=sin(a), c=cos(a)
      const tip=[x+s*.96,h*(.68+rand()*.11),z+c*.99]
      const foot=[x,h*(.35+.17*rand()),z]
      const pt=(origin,k,r)=>[origin[0]+r*sin(k*PI/3),origin[1],origin[2]+r*cos(k*PI/3)]
      for (let j=0;j<6;j++) quad(pt(foot,j,.092),pt(foot,j+1,.092),pt(tip,j+1,.029),pt(tip,j,.029),'#75664f')
    }
    // Small sheets of leaves break up the outer contour of each cluster.
    for (let i=0;i<16;i++) {
      const a=i*2.4, radius=i<9 ? 1.08 : .64
      const u=x+radius*sin(a), v=z+radius*cos(a)
      const y=h*(i<9 ? .61 : .78)+rand()*.69
      const col=pick(leaves)
      g.oval([u,y,v],[.72+rand()*.23,.87+rand()*.31,.69+rand()*.33],col)
      for (let j=0;j<23;j++) {
        const t=rand()*2*PI, b=rand()*2-1, r=.92*Math.sqrt(1-b*b)
        const m=u+r*sin(t), n=v+r*cos(t), f=y+b
        g.tri([m-.13,f-.06,n],[m+.13,f-.15,n+.16],[m+.05,f+.11,n-.13],pick(leaves))
      }
    }
    for(let i=0;i<9;i++) {
      const a=i*2*PI/9
      g.oval([x+.43*cos(a),.69,z+.94*sin(a)],[.31,.15+rand()*.16,.34],pick(leaves))
    }
  }
  function seat(side,z) {
    const x=side*7.7
    for(const d of [-.79,.79]) {
      box(x,.234,z+d,.5,.467,.092,iron)
      box(x+side*.247,.635,z+d,.065,.58,.061,iron)
    }
    for(let j=0;j<5;j++) box(x+(j-2)*.113,.48,z,.101,.055,2.09,j%2 ? '#b67950' : '#a66339')
    for(let j=0;j<3;j++) box(x+side*.21,.605+j*.129,z,.061,.111,2.09,'#ad6943')
  }
  function lamp(x,z) {
    post(x,z,.14,.185,.28,iron)
    post(x,z,2.12,.066,4.24,iron)
    post(x,z,3.71,.094,.12,steel)
    post(x,z,4.03,.13,.47,'#ffedd5','glow')
    post(x,z,4.29,.328,.076,iron)
    post(x,z,4.36,.204,.078,steel)
  }
  for (const s of [-1,1]) {
    tree(s*8.99,-6.26,5.48)
    if(s<0)tree(s*9.12,2.63,5.97)
    seat(s,-3.25)
    seat(s,.34)
    lamp(s*7.25,-1.44)
    lamp(s*10.48,-9.5)
    lamp(s*8.97,-17.11)
    for (let i=0;i<6;i++) {
      if(s>0&&i===5)continue
      const x=s*6.988, z=-9.86+i*2.68
      post(x,z,.336,.073,.67,iron)
      post(x,z,.633,.078,.056,steel)
      post(x,z,.69,.079,.064,iron)
    }
  }
  tree(-12.07,-13.02,6.14)
  seat(-1,6.69)
  tree(-9.19,9.52,5.72)

  // Blue and yellow district directory, with the basins picked out in teal.
  // Short strips stand for the index beneath the diagram.
  const tx=-7.89, tz=-9.04
  box(tx,1.23,tz,1.04,2.46,.19,'#152c3e')
  box(tx,.19,tz,1.06,.38,.22,steel,'metal')
  box(tx,2.34,tz+.105,.98,.19,.03,'#f7c34f')
  box(tx,1.57,tz+.101,.88,1.08,.02,'#237690')
  for (let j=0;j<5;j++) {
    const y=1.135+.215*j, width=.55+rand()*.3
    box(tx+(j%2 ? 1:-1)*(.88-width)*.5,y,tz+.115,width,.151,.016,'#90a8ac')
    for(let k=0;k<3;k++) {
      box(tx+(k-1)*.175,y,tz+.128,.153,.098,.014,j===3&&k===1?'#ffce62':'#d7dbc7')
    }
    box(tx-.115,.59+j*.068,tz+.107,.47+rand()*.17,.019,.014,'#b5ccca')
  }

  // Two flat whites and a notebook on the oak table.
  const at=cafeForTwo(g,iron,'#a45d39',steel,'#cf9060')
  for (const s of [-1,1]) {
    const cup=(h,r,d,c)=>g.cylinder(at(s*.117,h,s*.207),r,d,c,12)
    cup(.786,.08,.012,white)
    cup(.827,.049,.07,'#fff4e3')
    cup(.862,.042,.002,'#8c5638')
    g.box(at(s*.174,.829,s*.207),[.029,.034,.015],white)
  }
  g.box(at(-.152,.786,.011),[.139,.012,.176],'#f6e9cd',-.22)
  g.box(at(-.152,.794,.011),[.146,.004,.181],'#245558',-.22)
  g.box(at(-.188,.8,.002),[.008,.008,.144],iron,-.22,'metal')
}

// The same hip anchors and knee clearance apply in both streets. The seat
// extends 22 cm behind the hips and 23 cm forward, with no armrests.
export function cafeForTwo(g,frame,seat,rim,top) {
  const at=(x,y,z)=>[-3.9+x,y,2.1+z]
  const disc=(y,r,h,c,n,m='metal')=>g.cylinder(at(0,y,0),r,h,c,n,m)
  disc(.012,.155,.024,frame,16)
  disc(.385,.038,.726,frame,10)
  disc(.754,.38,.016,rim,24)
  disc(.771,.378,.018,top,24,'matte')
  for (const s of [-1,1]) {
    const chair=(x,y,z)=>at(x,y,s*(.86-z))
    g.box(chair(0,.439,.005),[.49,.042,.45],seat)
    for (const side of [-1,1]) {
      const x=side*.212
      g.box(chair(x,.211,.189),[.031,.422,.031],frame,0,'metal')
      g.box(chair(x,.416,-.231),[.031,.832,.031],frame,0,'metal')
      g.box(chair(x,.403,0),[.031,.032,.443],frame,0,'metal')
    }
    for (const y of [.692,.79]) g.box(chair(0,y,-.238),[.479,.084,.032],seat)
  }
  return at
}
