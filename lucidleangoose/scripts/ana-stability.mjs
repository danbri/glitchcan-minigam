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
// Training only. The live report uses 4016..4077 for antagonists. Use a
// spare tail word for the peak total normal head load over all 24 ticks.
// Reading the last contact list every 8 ticks can miss a whole impact.
export function trainingContacts(source) {
  const patch=(from,to)=>{
    if(source.split(from).length!==2)throw Error('Check contact interface '+from)
    source=source.replace(from,()=>to)
  }
  patch('var emitted=0u;', 'var headLoad=0.; var emitted=0u;')
  patch('let force=c.n*f.x+t;', 'if(c.a==16){headLoad+=f.x;} let force=c.n*f.x+t;')
  patch('write(1969,f32(emitted));', `write(1969,f32(emitted));
 let previous=select(report[4096*id+4095],0.,u32(p(3))%${interval}u==0u);
 write(4095,max(previous,headLoad*m(1)/dt));`)
  return source
}
