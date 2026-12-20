// Two open-sided kiosks on the east side of the plaza. Staff stand directly
// on the paving at u = -.62 and .66, v = -.21. The counter faces west.
export function kiosks(g) {
  const yaw=-Math.PI/2, ink='#202e35', cream='#fff4d8', brass='#d7a558'
  const oak='#ba7650', white='#f7f3e9', red='#ce3833', blue='#244468'
  for (const coffee of [true,false]) {
    const z=coffee?4.55:8.6
    const point=(u,y,v)=>[8.1-v,y,z+u]
    const box=(u,y,v,w,h,d,c,m)=>g.box(point(u,y,v),[w,h,d],c,yaw,m)
    const round=(u,y,v,r,h,c,m)=>g.cylinder(point(u,y,v),r,h,c,10,m)
    const sign=(u,y,v,w,h,text,c=cream,bg=ink)=>g.sign(point(u,y,v),w,h,text,c,bg,yaw)
    const paint=coffee?'#15554d':'#233d64', accent=coffee?'#f0b253':'#e95245'
    const name=coffee?'QUAY COFFEE':'WHARF GIFTS'

    // Folded metal canopy, timber soffit, end signs and a warm task light.
    box(0,2.585,0,3.44,.115,2.04,paint,'metal')
    box(0,2.651,0,3.36,.022,1.97,ink,'metal')
    box(0,2.507,-.02,3.36,.05,1.93,oak)
    box(0,2.41,.967,3.44,.37,.106,paint)
    box(0,2.233,.967,3.44,.026,.112,accent)
    sign(0,2.426,1.022,2.81,.315,name,cream,paint)
    box(0,2.469,.43,2.86,.03,.068,'#ffdf9f','glow')
    for (const s of [-1,1]) {
      box(s*1.672,2.401,-.047,.096,.347,1.927,paint)
      g.sign(point(s*1.722,2.403,-.038),1.72,.254,name,cream,paint,s===1?0:Math.PI)
      for(const v of [-.899,.694]) {
        box(s*1.62,1.26,v,.081,2.52,.081,paint,'metal')
        box(s*1.62,.098,v,.097,.196,.097,ink,'metal')
        box(s*1.62,2.16,v,.093,.087,.093,brass,'metal')
      }
    }
    // Hang the menu at the edge of the canopy for high viewing angles.
    box(0,2.135,.984,3.17,.18,.052,ink)
    sign(-.774,2.136,1.013,1.49,.172,coffee?'COFFEE  £3':'POSTCARDS  £1')
    sign(.774,2.136,1.013,1.49,.172,coffee?'SANDWICHES  £5':'MODEL BUSES  £6')
    box(0,2.136,1.017,.012,.117,.013,accent)

    // Back bar. Shallow stock shelves leave the full aisle behind the till.
    box(0,1.246,-.95,3.26,2.492,.098,paint)
    box(0,.445,-.793,3.17,.89,.25,ink)
    box(0,.91,-.785,3.17,.04,.293,oak)
    for(const h of [1.53,1.939]) {
      box(0,h,-.798,3.17,.038,.236,oak)
      box(0,h-.024,-.701,2.97,.012,.019,'#ffde9f','glow')
    }
    const colours=[cream,accent,coffee?'#a76637':'#619da7',coffee?'#b7cab5':'#f9c568']
    for(let i=0;i<12;i++) {
      const u=(i-5.5)*.249
      const h=coffee?.204+.02*(i%3):.256
      box(u,1.549+h/2,-.792,.185,h,.111,colours[i%4])
      box(u,1.549+h*.58,-.731,.123,coffee?.073:.111,ink)
      box(u,1.549+h*.61,-.724,.081,.02,cream)
    }

    // Oak ribs under the worktop. The finished top runs from v=.08 to .79.
    box(0,.443,.427,3.24,.886,.61,paint)
    box(0,.07,.438,3.3,.14,.649,ink,'metal')
    for(let j=-14;j<=14;j++)
      box(j*.109,.493,.749,.092,.7,.046,j%3?oak:'#ce8d5d')
    box(0,.878,.435,3.346,.042,.664,brass,'metal')
    box(0,.915,.435,3.396,.05,.71,cream)
    box(0,.502,.777,2.362,.322,.04,paint)
    sign(0,.504,.8,2.224,.269,coffee?'COFFEE & SANDWICHES':'LONDON SOUVENIRS',cream,paint)

    // The plaque opens the view of this kiosk. It contains no payment data.
    box(-.62,.96,.289,.293,.04,.198,ink)
    box(-.62,1.044,.303,.042,.163,.055,ink)
    box(-.62,1.139,.302,.311,.213,.037,ink)
    box(-.62,1.139,.281,.28,.18,.009,'#53929a','glass')
    box(-.62,1.256,.302,.133,.024,.034,'#50f099',coffee?'sale0':'sale1')
    box(-.62,.951,.721,.204,.022,.138,ink)
    box(-.62,1.019,.762,.033,.129,.045,ink)
    box(-.62,1.125,.788,.19,.19,.044,ink)
    box(-.62,1.125,.815,.16,.16,.01,'#ffffff')
    plaque(g,point,coffee?coffeeCode:giftsCode)

    if(coffee) {
      // Polished espresso machine and cup stacks on the return.
      box(-.2,1.122,-.778,.723,.378,.26,'#a6b3b2','metal')
      box(-.2,1.083,-.643,.613,.227,.015,ink)
      for(const u of [-.34,-.06]) {
        round(u,1.166,-.62,.046,.07,brass,'metal')
        box(u+.044,1.143,-.586,.159,.024,.032,ink)
        round(u,1.002,-.612,.044,.083,white)
      }
      box(-.2,.95,-.649,.687,.036,.173,'#b9c1bb','metal')
      for(let i=0;i<3;i++) {
        const u=-1.339+i*.153, h=.18+.054*(i%2)
        round(u,.94+h/2,.439,.064,h,cream)
        round(u,1.027,.439,.065,.083,paint)
        round(u,.94+h,.439,.071,.018,ink)
      }
      // Triangular sandwich halves on two open display shelves.
      for(const u of [.183,1.429]) for(const v of [.292,.677])
        box(u,1.119,v,.022,.358,.022,brass,'metal')
      for(const y of [.963,1.147]) {
        box(.806,y,.485,1.293,.026,.43,ink)
        for(let i=0;i<5;i++) {
          const u=.327+i*.24
          for(const [v,c] of [[.406,'#bb803e'],[.5,'#73913e'],[.526,'#d47246'],[.554,'#f5c881']]) {
            const d=v===.406||v===.554?.094:.028
            const p=(x,h,t)=>point(u+x,y+.014+h,v+t)
            const a=p(-.099,0,0),b=p(.1,0,0),c0=p(-.099,.141,0)
            const A=p(-.099,0,d),B=p(.1,0,d),C=p(-.099,.141,d)
            g.tri(A,B,C,c)
            g.tri(a,c0,b,c)
            g.tri(A,C,c0,c)
            g.tri(A,c0,a,c)
            g.tri(B,b,c0,c)
            g.tri(B,c0,C,c)
          }
        }
      }
      box(.806,1.302,.485,1.33,.03,.45,paint)
      box(.806,1.286,.69,1.31,.01,.02,'#ffdf9f','glow')
    } else {
      // A revolving postcard rack and a row of miniature red double-deckers.
      round(-1.205,.962,.442,.208,.044,ink,'metal')
      round(-1.205,1.249,.442,.023,.536,brass,'metal')
      for(let j=0;j<3;j++) {
        const h=1.08+j*.166
        round(-1.205,h-.085,.442,.202,.016,ink)
        for(let i=0;i<6;i++) {
          const a=i*Math.PI/3
          const card=(r,y,w,height,c)=>g.box(point(-1.205+r*Math.sin(a),y,.442+r*Math.cos(a)),
            [w,height,.012],c,yaw+a)
          card(.16,h,.16,.13,white)
          card(.168,h+.012,.138,.086,colours[(j+i)%4])
          card(.176,h-.003,.108,.032,blue)
        }
      }
      for(let j=0;j<2;j++) {
        const y=.94+.147*j,v=.591-.258*j
        if(j) box(.825,y-.073,v,1.36,.146,.212,paint)
        for(let i=0;i<4;i++) {
          const u=.324+i*.333
          box(u,y+.096,v,.273,.138,.103,red)
          for(const h of [.078,.135]) {
            box(u,y+h,v+.053,.236,.035,.011,ink,'glass')
            for(const side of [-1,1])box(u+side*.049,y+h,v+.06,.009,.037,.006,red)
          }
          for(const side of [-1,1])g.oval(point(u+side*.086,y+.03,v),[.057,.032,.032],ink)
        }
      }
    }
  }
}

// Version 6-L, one number per row, leftmost module in the low bit.
// https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=coffee
const coffeeCode=[
  0x1fdd69d247f,0x1047d27f541,0x1750cb13a5d,0x17527c3535d,0x175b09e885d,0x1054c31db41,
  0x1fd5555557f,0x001d8f49e00,0x0abaf4af7df,0x1bf92be0c83,0x0990c339261,0x1305961d01c,
  0x0e2b2da9bee,0x17e94ede093,0x0650a507de4,0x0b70c794b9e,0x06027c27cc0,0x11fd2bd2f38,
  0x0157e13e3ea,0x039d42c2720,0x0682ed3c7f1,0x11fd7bc9797,0x01b6835a3ee,0x0bed070d298,
  0x1c06743e257,0x19dd0bd4809,0x06e1a5391cb,0x00b94354496,0x1e9a78216f8,0x1dfe09fc339,
  0x0333b723b45,0x03f44e54825,0x1df2f9a2a49,0x1d141bd2f00,0x0559b41e37f,0x09114b13a41,
  0x05f37ca435d,0x100b0dcb35d,0x0774843e55d,0x0ad9c79d141,0x06caf42e57f,
]
// https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=gifts
const giftsCode=[
  0x1fdd69d027f,0x1047d239f41,0x1750cb1545d,0x17527c20d5d,0x175b09fda5d,0x1054c305b41,
  0x1fd5555557f,0x001d8f50200,0x0abaf4a6ddf,0x1bf92be282a,0x0990c35fac8,0x1305961ba8e,
  0x0e2b2dbcfe6,0x17e94ecb51c,0x0650a51e1c7,0x0b70c78d28c,0x06027c2f356,0x11fd2bd083c,
  0x0157e1381f9,0x039d42c4433,0x0682ed29669,0x11fd7b9c01d,0x01b68343dd0,0x0bed0714b88,
  0x1c067436d65,0x19dd0bd6e1a,0x06e1a51f15e,0x00b94352434,0x1e9a783417d,0x1dfe09a900f,
  0x0333b73a7ed,0x0bf44e4d02d,0x1df2f9aa1c1,0x1d141bd0b00,0x0559b47817f,0x09114b15e41,
  0x05f37cc115d,0x100b0dde15d,0x07748427b5d,0x0ad9c794b41,0x06caf42697f,
]

function plaque(g,point,rows) {
  const n=rows.length, pitch=.16/(n+8) // four clear modules on each edge
  const at=(x,y)=>point(-.62+(x-n/2)*pitch,1.125+(n/2-y)*pitch,.821)
  const dark=rows.map(row=>Array.from({length:n},(_,i)=>Math.floor(row/2**i)%2))
  // Merge horizontal runs and extend each solid rectangle down the face.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
    if(!dark[y][x])continue
    let r=x+1,b=y+1
    while(r<n&&dark[y][r])r++
    while(b<n&&dark[b].slice(x,r).every(Boolean))b++
    for(let j=y;j<b;j++)dark[j].fill(0,x,r)
    const tl=at(x,y),tr=at(r,y),br=at(r,b),bl=at(x,b)
    g.tri(tl,bl,br,'#06090a')
    g.tri(tl,br,tr,'#06090a')
  }
}
