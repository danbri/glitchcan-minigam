// Shared training utilities. One capture every 24 mechanical ticks.
export const interval=24
export function random(seed){
  let n=seed>>>0
  return ()=>{
    n=(Math.imul(1664525,n)+1013904223)>>>0
    return (n+.5)/4294967296
  }
}
export function normal(r){return Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r())}
// Practice reserves the neural peak slot (4094) for head-to-body
// contact, and 4095 for head-to-ground. Keep the peaks independent.
// Reading the last contact list every 8 ticks can miss a whole impact.
export function trainingContacts(source) {
  const patch=(from,to)=>{
    if(source.split(from).length!==2)throw Error('Check contact interface '+from)
    source=source.replace(from,()=>to)
  }
  patch('var emitted=0u;', 'var headLoad=0.; var selfLoad=0.; var emitted=0u;')
  patch('let c=contact(n);let f=work[id].lambda[n];', `let c=contact(n);let f=work[id].lambda[n];
   if(c.a==16 || c.b==16){
     if(c.b==1001){headLoad+=f.x;}else{selfLoad+=f.x;}
   }
   `)
  patch('write(1969,f32(emitted));', `write(1969,f32(emitted));
 let fresh=u32(p(3))%${interval}u==0u;
 let previous=select(report[4096*id+4095],0.,fresh);
 let internal=select(report[4096*id+4094],0.,fresh);
 write(4094,max(internal,selfLoad*m(1)/dt));
 write(4095,max(previous,headLoad*m(1)/dt));`)
  return source
}
