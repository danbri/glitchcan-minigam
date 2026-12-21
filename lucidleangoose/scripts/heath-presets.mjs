// Slider multipliers in the seven regions of reflex-tissue.js. The fitted
// mesh's rest thickness in heath-human.mjs stays fixed when presets change.
export const presets={
  kit:{
    M:{kg:109,impulse:22,depth:{thigh:.65,calf:1,arm:.25,abdomen:.75,glutes:.25,jaw:1.35,chest:.75}},
    F:{kg:109,impulse:22,depth:{thigh:.25,calf:.70,arm:.55,abdomen:.85,glutes:.25,jaw:1.30,chest:.85}}
  },
  human:{
    M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},
    F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}
  }
}

// A single parameter space for both source meshes. Length change above
// the hip (mm), arm reach ratio, shoulder breadth ratio, hip breadth ratio,
// waist, ribs, leg and arm girth ratios, cheek, jaw and nose ratios, plus
// an albedo multiplier for exposed skin. Feet keep the solver's contact pad.
const neutral=[0,1,1,1, 1,1,1,1, 1,1,1,1]
// Preferred arm excursion and walking speed are individual motor goals.
// Do not infer either from shape, sex, wardrobe or body mass.
function adult(name,form,kg,swing,pace,shape,depth){
  const [thigh,calf,arm,abdomen,glutes,jaw,chest]=depth??[]
  const base=presets.human[form]
  return {name,id:name.toLowerCase(),form,...base,kg,swing,pace,shape,
    depth:depth?{thigh,calf,arm,abdomen,glutes,jaw,chest}:base.depth}
}
export const cast=[
  adult('Mira','F',110,1,1,neutral),
  adult('Leon','M',110,1.12,0.98,neutral),
  adult('Robin','M',120,0.8,0.99,[28,1.03,1.11,1.13, 1.34,1.12,1.12,1.14, 1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),
  adult('Ruth','F',118,1.06,1.035,[-30,.98,1.09,1.21, 1.42,1.15,1.16,1.17, 1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),
  adult('Eli','M',64,0.74,1.02,[-55,.97,.90,.93, .90,.93,.90,.85, .96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),
  adult('Anya','F',61,1.19,0.985,[-91,.91,.92,.94, .93,.93,.90,.89, .96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),
  adult('Nell','F',82,0.9,1.04,[47,1.08,1.12,.98, 1.02,1.06,1.12,1.18, 1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),
  adult('Omar','M',96,1.2,1.015,[-20,.98,1.16,1, 1.04,1.15,1.16,1.20, 1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),
  adult('Jules','F',93,0.84,0.98,[-57,.95,.99,1.16, 1.15,1.01,1.13,1.03, 1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),
  adult('Ian','M',85,1.08,0.965,[73,1.09,.97,1.02, .98,.96,.97,.92, .95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),
  adult('Alma','F',77,0.71,1.03,[5,1.03,.95,1.05, 1.09,1.03,1,1.01, .94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),
  adult('Finn','M',104,0.93,0.985,[-78,.93,1.04,1.11, 1.29,1.06,1.06,1.02, 1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])
]
// Keep the original twelve in their existing street and face slots.
export const mira2={...cast[0],name:'Mira2',id:'mira2',face:.5,look:'terracotta',
  pace:.96,swing:.89,shape:[27,1.035,.98,1.18, 1.25,1.09,1.16,1.14, 1.005,1.015,1.025,1]}
export const ana={...adult('Ana','F',74,1.13,1.045,[-49,.957,1.045,.948, .94,1.035,.95,1.055, .965,.942,1.045,1],
  [.82,1.13,1.08,.71,.95,1.1,.9]),face:.75,look:'flight'}
export const soloCast=[...cast,mira2,ana]
// Fitted looks in cast order. A blank selection follows the person.
export const everyday=['linen','oxford','rollneck','cardigan','hoodie','denim','breton','blouson','crew','overshirt','parka','henley']

const streetOutfits={
  wharf:everyday,
  titan:['breton','parka','overshirt','raincoat','henley','trench','linen','denim','hoodie','rollneck','cardigan','oxford']
}
export function streetLook(p,i,scene){
  return p.look??p.uniform??streetOutfits[scene][i]
}

export function chestSupport(form,exercise,choice='auto'){
  if(choice!=='auto')return {none:0,light:.2,everyday:.64,sport:1.6}[choice]
  return form==='F'?(exercise==='run'?1.6:.64):.2
}
export function chestTransfer(form,exercise,look){
  if(form!=='F')return 1
  const structured=['fatigues','police','fire','surgeon','baker'].includes(look)
  return (exercise==='run'?.9:1)*(structured?.9:1)
}

// Staff use the same fitted bodies, with independent face seeds and clothing.
export const streetCast=cast.concat([
  [4, 'oxford',72, .96], [10,'crew',82,1.04],
  [3, 'henley',97,.92], [7,'overshirt',88,1.05]
].map(([index,uniform,kg,width],i)=>{
  const person=cast[index],shape=person.shape.slice()
  shape[0]+=i%2?-38:20
  for(const k of [2,4,5,8,9])shape[k]*=width
  return {...person,id:['Dev','Anna','Jane','Saleh'][i],source:person.id,uniform,shape,kg,face:index+24}
}))

// Forward reach biases the equilibrium of the ankle antagonists.
// Individual preferences change effort, never the physics clock.
// Keep the same gains on a stop. Only zero the distance command.
// Keep the previous step available for controlled comparisons. Omission
// removes one extra demand. The underlying antagonists remain active.
export function stepCommand(person,propel,stop=false,roll='flat',forefoot=false,stride=false){
  if(!propel)return {stepLength:stop?0:.135}
  const extra=roll==='flat'?{}:{toeOff:roll==='calf'?0:.28,
    heelLead:roll==='shin'?0:.14,flexion:roll==='knee'?0:.21}
  return {stepLength:stop?0:stride ? .25 : .18,pushOff:roll==='flat' ? .12 : .15,...extra,armSwing:person.swing,
    forwardBias:forefoot?Math.min(.21,Math.max(.16,.18+.65*(person.pace-1))):Math.min(.32,Math.max(.20,.26+1.5*(person.pace-1)))}
}
