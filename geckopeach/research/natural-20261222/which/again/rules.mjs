import * as c from '../../../../which/code.js'
const K=c.KINDS.map(k=>k.id), idx=K.map(k=>c.CLIPS.flatMap((x,i)=>x.kind===k?[i]:[]))
const run=(f)=>{const a=c.CLIPS.map(()=>0);K.forEach((k,j)=>{a[idx[j][0]]=f[j][0];a[idx[j][1]]=f[j][1]});const t=c.tally(a);return [t,c.lines(t)]}
const pairs=[];for(let i=1;i<6;i++)for(let j=i;j<6;j++)pairs.push([i,j])
// all answers: every multiset for R HH HO HX OH OO (points classes are enough), K and P apart
const cls=new Map();for(const p of pairs){const s=p[0]+p[1],h=s>=8&&p[0]>=3?'p':s<=4&&p[1]<=3?'r':'m';const k=s+h;if(!cls.has(k))cls.set(k,{p,n:0});cls.get(k).n+=p[0]===p[1]?1:2}
const L=[...cls.values()];console.log('classes',[...cls.keys()].join(' '))
const cnt={};let forced=0,w3t3=0,contra=0,contraEx,n=0
for(const R of L)for(const HH of L)for(const HO of L)for(const HX of L)for(const OH of L)for(const OO of L){const [t,l]=run([R.p,HH.p,HO.p,HX.p,OH.p,OO.p,[3,3],[5,5]]);n++;const T=l[0].rule,W=(l.find(x=>/^W/.test(x.rule))||{}).rule||'-',w=l.filter(x=>/^W/.test(x.rule)).length;if(T!=='T1'&&w!==1)throw Error('W count '+w);const key=T+' '+W;cnt[key]=(cnt[key]||0)+1
 if(['W1','W2','W3','W7','W8'].includes(W)&&t.OO.heard==='person'){contra++;contraEx??=JSON.stringify(Object.values(t).map(x=>x.id+x.points))+W}
 if(W==='W3'&&T==='T3'&&/sound loses more/i.test(l.find(x=>x.rule==='W3').text)){w3t3++;if(t.OH.points>=t.HO.points)forced++}}
console.log(n,cnt,{contra,contraEx,w3t3,forced})
// a listener: hidden value of the kind + chance for each clip (sd), rounded to 1..5
const g=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random()),N=20000
const sim=(name,mu,sd)=>{const o={};for(let i=0;i<N;i++){const l=run(mu.map(m=>[0,0].map(()=>Math.min(5,Math.max(1,Math.round(m+sd*g()))))))[1];const W=(l.find(x=>/^W/.test(x.rule))||{rule:''}).rule,T=l[0].rule;o[T]=(o[T]||0)+100/N;if(W)o[W]=(o[W]||0)+100/N}
 console.log(name,'sd',sd,Object.entries(o).sort().map(([a,b])=>a+' '+b.toFixed(0)).join('  '))}
for(const sd of [.7,1])for(const [n,m] of Object.entries({ //R HH HO HX OH OO K P
 'only the sound':[4.6,4.6,4.5,4.5,1.5,1.3,2,4.5],'only the rhythm':[4.6,4.6,1.8,4.5,4.5,1.8,2,4.5],'both':[4.6,4.6,1.8,4.5,1.5,1.2,2,4.5],'sound; a changed person is in between':[4.6,4.6,3,3,1.5,1.3,2,4.5],'both; a changed person is in between':[4.6,4.6,1.5,3,1.5,1.2,2,4.5],'nothing is wrong':[4.6,4.6,4.5,4.5,4.5,4.5,4.5,4.5],'tool is a robot':[4.6,2.5,2,2,1.5,1.2,2,4.5],'both weak':[4.6,4.6,3.2,4.5,3,2.5,3,4.5]}))sim(n,m,sd)
