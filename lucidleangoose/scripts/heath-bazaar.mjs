import {cafeForTwo} from './heath-wharf.mjs'

// Orchid Walk. The market borders a 13.2 × 21.2 m promenade with one café table.
// See src/expedition/scene.wgsl for marketSDF and the tea stall.
export function bazaar(g) {
  const { sin, cos, PI } = Math
  const cream = '#ffe1a3', clay = '#bb5940', ink = '#352437', gold = '#eead54'
  const bronze = '#71413b', pool = '#1c434b', pink = '#ed6278', teal = '#208888'
  let seed = 109
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const pick = a => a[Math.floor(random()*a.length)]
  const quad = (a,b,c,d,color,mat) => {
    g.tri(a,b,c,color,mat)
    g.tri(a,c,d,color,mat)
  }

  // +z always points out of the shop, towards the street.
  function facade(x,z,yaw=0) {
    const s = sin(yaw), c = cos(yaw)
    const p = (u,y,v) => [x+c*u+s*v, y, z-s*u+c*v]
    const block = (u,y,v,w,h,d,color,mat) => g.box(p(u,y,v),[w,h,d],color,yaw,mat)
    const plate = (u,y,v,w,h,color,mat) => {
      quad(p(u-w/2,y-h/2,v),p(u+w/2,y-h/2,v),p(u+w/2,y+h/2,v),p(u-w/2,y+h/2,v),color,mat)
    }
    function arch(u,y,width,height,lit=false) {
      const r = width/2, top = y+height-r
      function cut(radius,v,color,mat) {
        plate(u,(y+top)/2,v,radius*2,top-y,color,mat)
        const point = t => p(u+radius*cos(t),top+radius*sin(t),v)
        for(let i=0;i<8;i++) g.tri(p(u,top,v),point(i*PI/8),point((i+1)*PI/8),color,mat)
      }
      cut(r+.11,.015,'#e9a765')
      cut(r,.029,'#633034')
      cut(r*.82,.044,lit?'#ffaf52':ink,lit?'glow':'glass')
      if (lit || width>1) {
        plate(u,y+height*.46,.052,.048,height*.91,bronze)
        plate(u,top,.053,width*.85,.055,bronze)
      }
      block(u,y-.05,.085,width+.31,.11,.25,'#ebae76')
    }
    return {p,block,plate,arch}
  }

  function house(x,z,yaw,w,h,color,levels=1) {
    const {p,block,plate,arch} = facade(x,z,yaw)
    block(0,h*.5,-2.5,w,h,5,color)
    block(0,1.66,-.04,w,3.32,.19,'#8b3940')
    block(0,3.22,.06,w+.18,.24,.37,'#e58b57')
    block(0,3.06,.25,w-.25,.045,.045,gold,'glow')
    for(let u=-w/2+.55;u<w/2;u+=1.08) {
      plate(u,1.55,.061,.95,2.86,pool,'glass')
      plate(u,2.51,.071,.94,.065,bronze)
      plate(u,.52,.071,.94,.07,bronze)
    }
    const cols = Math.max(2,Math.floor(w/1.43))
    for(let k=0;k<levels;k++) {
      const y = 3.77+2.1*k
      for(let i=0;i<cols;i++) arch(w*((i+.5)/cols-.5),y,.71,1.28,random()<.24)
    }
    block(0,h-.31,-2.49,w+.18,.16,5.3,clay)
    block(0,h,-2.49,w+.41,.25,5.44,'#ffb47a')
    block(.05*w,h+.72,-2.86,w*.71,1.44,3.18,color)
    block(.05*w,h+1.4,-2.86,w*.74,.14,3.26,'#f19564')
    block(-w*.14,h+.83,-1.258,w*.23,.59,.05,pool)
    for(let i=0;i<4;i++) block(-w*.14,h+.64+i*.12,-1.2,w*.24,.06,.1,bronze)
    const [a,,b] = p(w*.25,0,-2.8)
    g.cylinder([a,h+1.94,b],.48,1.04,'#98524a',12,'metal')
    g.cylinder([a,h+2.44,b],.53,.11,gold,12,'metal')
  }

  function tower(x,z,w,h,color) {
    const band = (y,size,depth,c) => g.box([x,y,z],[w+size,depth,w+size],c)
    band(h/2,0,h,color)
    band(h-1.09,.34,.35,'#934135')
    band(h-.88,.51,.18,cream)
    band(h-.34,.46,.96,color)
    for(const yaw of [0,PI/2, -PI/2]) {
      const {block,plate,arch} = facade(x+w*.5*sin(yaw),z+w*.5*cos(yaw),yaw)
      for(let i=0;i<5;i++) {
        const u = w*((i+.5)/5-.5)
        block(u,h+.37,-.08,w*.119,.58,.66,color)
        block(u,h+.68,-.08,w*.132,.12,.73,'#efae66')
        plate(u,h-.43,.24,.14,.29,bronze)
      }
      for(let i=-1;i<=1;i++) {
        for(let y=h-3.34;y>3;y-=2.29) arch(i*w*.249,y,w*.119,1.46,random()<.22)
      }
      for(const sign of [-1,1]) block(sign*(w/2-.21),(h-1)/2,.06,.34,h-1,.2,'#d07840')
    }
    g.cylinder([x,h+1.31,z],.046,2.6,ink,6,'metal')
    g.cylinder([x,h+2.62,z],.085,.21,pink,6,'glow')
  }

  function stack(x,z,h,r) {
    const step = h*.051
    g.cylinder([x,h*.325,z],r*1.12,h*.65,bronze,12)
    for(let i=0;i<7;i++) g.cylinder([x,h-(i+.5)*step,z],r,step,i%2?cream:'#241d2e',12)
    g.cylinder([x,h,z],r*1.2,.19,ink,12,'metal')
    g.cylinder([x,h+.13,z],r*1.05,.08,pink,12,'glow')
  }

  // Offset skyline, with a distant elevated line visible through the end of the lane.
  for(let i=-8;i<=8;i++) {
    const x = i*6.8, z = -37-random()*15, h = 6+random()*17
    const color = pick(['#ae595c','#e18866','#855266','#c66855'])
    g.box([x,h/2,z],[6.3,h,7],color)
    g.box([x,h+1,z],[4.7,2.2,5],color)
    for(let y=3;y<h;y+=2.1) {
      g.box([x,y,z+3.55],[5.92,.65,.14],pool,0,'glass')
      g.box([x+random()*4-2,y,z+3.63],[1.66,.57,.035],gold,0,'glow')
    }
    if(i%3===1) stack(x,z,h+6,.42)
  }
  for(const [y,h,c] of [[5.42,1.12,bronze],[5.91,.3,clay],[5.23,.09,gold]]) {
    g.box([0,y,-31],[59,h,1.9-h*.35],c,0,c===gold?'glow':'matte')
  }
  for(let x=-22;x<23;x+=8) g.box([x,2.5,-31],[1,5,1.35],clay)
  for(const [x,z,w,h,col] of [
    [-14,-10,5.2,12.2,'#d88942'],[-8.1,-17.1,5.2,9.1,'#db7c3e'],
    [7,-17.5,5.3,11.6,'#d9914c'],[15.4,-8,5.4,13,'#d8744b'],
    [-18,4,6,15,'#bc6451'],[1.1,-28.6,4.1,8.8,'#c36b59']
  ]) tower(x,z,w,h,col)
  for(const a of [[-17,-14,15,.54],[-11,-17,12.8,.35],[-2.8,-21,10,.41],
    [-1.36,-22,8,.31],[10.7,-19,16,.57],[13,-21,12,.4],[-15,1,12.8,.48]]) stack(...a)
  house(-5.6,-14.1,0,7.8,5.61,'#da7357')
  house(5.43,-14.21,0,7.2,7.68,'#d87265',2)
  for(const side of [-1,1]) {
    const yaw = -side*PI/2
    house(side*10.63,-8.3,yaw,7,5.58,'#d78151')
    house(side*10.32,-1.43,yaw,6.8,7.79,'#c55853',2)
    house(side*10.84,5.56,yaw,7.21,5.67,'#ec9268')
  }

  // A turned metal profile, bottom to top. Each ring can have its own finish.
  function lathe([x,y,z],profile,sides=12,mat='metal') {
    const ring = ([height,r],i) => [x+r*sin(2*PI*i/sides),y+height,z+r*cos(2*PI*i/sides)]
    for(let j=1;j<profile.length;j++) for(let i=0;i<sides;i++) {
      const low = profile[j-1], high = profile[j], color = high[2]
      const a=ring(low,i), b=ring(low,i+1), c=ring(high,i+1), d=ring(high,i)
      if(low[1]) g.tri(a,b,c,color,mat)
      if(high[1]) g.tri(a,c,d,color,mat)
    }
  }

  function tree(x,z,h,r) {
    const base = [x,h,z]
    g.cylinder([x,h*.5,z],.18,h,'#604544',10,'metal')
    g.cylinder([x,.31,z],.34,.62,bronze,10,'metal')
    g.cylinder([x,.59,z],.36,.07,gold,10,'metal')
    lathe(base,[[-.37,.19],[-.28,.43,bronze],[-.19,.45,gold],[0,.77,bronze],
      [.09,r*.84,'#415650'],[.32,r,'#70856c'],[1.48,r,'#95a884'],[1.57,r*.92,'#bbbe86'],
      [1.62,r*.81,'#84966c'],[1.65,0,'#506744']],24,'matte')
    for(const [y,d,color,mat] of [[.29,.082,bronze,'metal'],[.4,.046,'#7cffe1','glow'],
      [1.44,.081,'#52665a','metal']]) g.cylinder([x,h+y,z],r+.016,d,color,24,mat)
    for(let i=0;i<24;i++) {
      const a = (i+.5)*PI/12
      const surface = facade(x+sin(a)*r*.994,z+cos(a)*r*.994,a)
      for(let j=0;j<4;j++) {
        const depth=.01+random()*.31
        surface.plate((random()-.5)*r*.18,h+1.405-depth/2,.001*j,
          .014+random()*.051,depth,pick(['#687f65','#819c77','#9bb18e']))
      }
      if(i%4===0) surface.block(0,h+.85,.014,.052,1.16,.048,'#617561')
    }
    // Waxy fronds spread from the top and fold down over the rim.
    for(let i=0;i<44;i++) {
      const a = i*2.4, length = r*(.35+random()*.77), rise = .24+random()*.54
      const leaf = (t,off) => [x+length*t*sin(a)+off*cos(a),
        h+1.63+4*rise*t*(1-t)-.37*t*t,z+length*t*cos(a)-off*sin(a)]
      for(let k=0;k<4;k++) {
        const v=k/4, u=(k+1)/4
        const w=t=>.012+.16*sin(PI*t)
        quad(leaf(v,-w(v)),leaf(u,-w(u)),leaf(u,w(u)),leaf(v,w(v)),
          ['#466451','#8a9b57','#9fa959','#5f8259'][i%4])
      }
    }
  }
  tree(-8.19,-3.94,3.1,1.24)
  tree(-8.61,5.6,3.3,1.5)
  tree(8.36,-2.3,3.47,1.38)
  tree(2.46,-12.68,3.32,1.45)
  tree(-9,-12.74,3.8,1.47)

  function stall(x,z,yaw,tint,name,kind) {
    const {p,block,plate} = facade(x,z,yaw)
    for(const u of [-1.51,1.51]) for(const v of [-.94,.79]) {
      const h = v<0?3.09:2.54
      block(u,h/2,v,.073,h,.073,bronze,'metal')
      block(u,.2,v,.129,.4,.129,ink)
      block(u,2.2,v,.099,.114,.099,gold,'metal')
    }
    block(0,2.51,.79,3.34,.078,.084,bronze)
    block(0,3.04,-.94,3.32,.085,.09,bronze)
    block(0,.44,.36,2.95,.88,.82,'#6c3133')
    block(0,.9,.36,3.07,.086,.9,'#d5884b')
    block(0,.78,.78,2.93,.045,.03,gold,'metal')
    for(let i=-2;i<=2;i++) {
      block(i*.569,.42,.78,.51,.58,.036,tint)
      plate(i*.569,.42,.801,.39,.49,bronze)
      plate(i*.569,.42,.807,.33,.435,tint)
    }
    block(0,.85,-.98,3,1.7,.19,ink)
    block(0,1.46,-.87,2.77,.068,.27,gold)
    for(let i=0;i<9;i++) {
      const u = (i-4)*.293, h = .19+.28*random()
      block(u,1.49+h/2,-.824,.19,h,.19,pick([tint,cream,clay,teal]))
      plate(u,1.638,-.72,.14,.078,cream)
    }
    for(let i=0;i<11;i++) {
      const color = i%2?cream:tint
      const a = (i-5.5)*.31, b=a+.31
      const roof = (u,t) => p(u,3.14-.7*t-.142*sin(t*PI),-1.17+2.25*t)
      for(let j=0;j<5;j++) {
        const t=j*.2, v=t+.2
        quad(roof(a,t),roof(a,v),roof(b,v),roof(b,t),color)
      }
      plate(a+.155,2.366,1.08,.31,.15,color)
      g.tri(p(a,2.292,1.08),p(a+.155,2.179,1.08),p(b,2.292,1.08),color)
    }
    for(const u of [-1.215,1.215]) {
      block(u,2.22,.71,.024,.53,.024,ink)
      lathe(p(u,1.81,.71),[[0,0],[.016,.09,ink],[.06,.125,tint],[.267,.125,'#ffbd62'],[.3,.076,gold],[.32,0,ink]],8,'glow')
    }
    g.sign(p(0,2.061,.86),1.56,.33,name,cream,ink,yaw)
    for(let j=0;j<5;j++) {
      const u = (j-2)*.54, col=pick(['#b75735','#de7941','#bc6e4f','#4ba499',gold])
      if(kind===0 || (kind===1 && j===0)) {
        const h=.4+random()*.32
        lathe(p(u,.945,.4),[[0,.125],[.05,.16,gold],[.21,.21,col],[.32,.18,col],
          [h*.87,.083,col],[h,.085,gold],[h,.06,cream],[h-.05,0,ink]],9)
      } else if(kind===1) {
        block(u,1,.42,.51,.125,.61,bronze)
        const fruit = ['','#ff882f','#f74240','#ffca27','#9cba49'][j]
        for(const d of [-.1,.1]) for(const v of [.28,.5]) g.oval(p(u+d,1.13,v),[.114,.106,.118],fruit)
        g.oval(p(u,1.28,.39),[.123,.112,.12],fruit)
      } else {
        for(let n=0;n<3+j%3;n++) block(u,1+n*.104,.46,.43,.098,.5,pick([teal,cream,clay,pink,gold]))
      }
    }
  }

  stall(-7.98,2.94,PI/2,'#ce3542','COPPER',0)
  stall(-7.98,-.78,PI/2,teal,'FRUIT',1)
  stall(-8.03,-7.31,PI/2,'#db752b','SILK',2)
  stall(-5.29,-11.96,0,'#00898c','TEA',0)
  stall(-1.57,-11.96,0,'#dc4056','SPICE',1)
  stall(5.56,-11.96,0,'#875184','SILK',2)
  stall(8.03,-6.1,-PI/2,'#e34536','NOODLES',0)
  stall(8.03,1.5,-PI/2,'#d5872d','CLOTH',2)

  // Suspended lanterns follow a shallow catenary along the market frontage.
  function lights(x,z,yaw,length,n) {
    const {p,block} = facade(x,z,yaw)
    const cable = (i,dy) => p(length*(i/n-.5),3.39+2.1*(i/n-.5)**2+dy,0)
    for(const j of [-1,1]) block(j*length/2,1.975,0,.046,3.95,.05,bronze,'metal')
    for(let i=0;i<n;i++) {
      quad(cable(i,0),cable(i+1,0),cable(i+1,.023),cable(i,.023),bronze)
      const u=i+.5
      g.cylinder(cable(u,-.125),.088,.204,[gold,'#ff8849',pink,'#60f9c6',cream][i%5],6,'glow')
      g.cylinder(cable(u,-.025),.074,.06,bronze,6)
    }
  }
  lights(-6.93,-2.32,PI/2,14,25)
  lights(6.95,-3.16,-PI/2,13,24)
  lights(-.42,-10.73,0,13,24)

  // The hovering taxi, with a wraparound windscreen and luminous drive rings.
  const cab = facade(-3.9,-13.12,.36)
  for(const side of [-1,1]) {
    const u=side*1.47
    g.oval(cab.p(u,4.86,0),[.72,.56,.73],pink,'metal')
    lathe(cab.p(u,4.03,0),[[0,0],[0,.26,'#84ffe1'],[.11,.34,ink],[.17,.38,teal],[.33,.42,bronze]],12)
    g.cylinder(cab.p(u,4.126,0),.365,.062,'#62fff2',12,'glow')
    cab.block(u,4.91,.717,.41,.088,.048,cream,'glow')
  }
  cab.block(0,4.87,0,2.96,1.08,1.39,pink,'metal')
  cab.block(0,4.472,0,2.99,.15,1.41,'#992c52','metal')
  cab.block(0,5.088,0,3.11,.44,1.428,'#191f3c','glass')
  for(let i=-1;i<=1;i++) cab.block(i*.94,5.088,.72,.05,.46,.034,pink)
  cab.block(0,4.746,.709,3.51,.06,.063,'#ffb8f3','glow')
  cab.block(0,5.48,0,1.14,.13,.44,'#ffcd6e','glow')

  // Glazed cups, a beaten copper tea urn and a brass-edged teal table.
  const at=cafeForTwo(g,bronze,'#ad4036',gold,pool)
  for(const s of [-1,1]) {
    lathe(at(.093*s,.78,.211*s),[[0,.032],[.019,.033,gold],[.069,.054,teal],
      [.077,.055,cream],[.077,.047,gold],[.068,.045,cream],[.068,0,'#682e1f']],10,'matte')
  }
  lathe(at(-.163,.78,.014),[[0,.051],[.013,.061,gold],[.046,.079,clay],
    [.122,.073,'#c77343'],[.15,.045,bronze],[.161,.054,gold],
    [.177,.026,clay],[.182,.012,gold],[.199,.012,bronze],[.201,0,gold]],12)
}
