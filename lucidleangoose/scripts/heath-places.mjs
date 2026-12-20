// Local knowledge shared by the whole cast. Coordinates are in study
// metres, not surveyed London coordinates. The service point is where a
// visitor stands, distinct from the place or the till it serves.
import {station} from './heath-station.mjs'
const place=(id,name,use,x,z)=>({id,name,use,x,z})
const common=[
  place('table','Café table','Sit and talk',-3.9,2.1),
  place('bench','Bench','Meet a friend',7.65,.34)
]
export const coffee=place('coffee','Quay Coffee','Buy coffee or sandwiches',6.59,3.70)
export const gifts=place('gifts','Wharf Gifts','Buy postcards or model buses',6.59,7.75)
export const market=[
  place('fruit','Fruit','Buy fruit',-5.84,-.78),
  place('copper','Copper','Browse metalwork',-5.84,2.94),
  place('silk','Silk','Browse fabrics',-5.84,-7.31),
  place('noodles','Noodles','Buy food',5.84,-6.1),
  place('cloth','Cloth','Browse fabrics',6.43,1.5)
]
export const places={
  wharf:[...common,coffee,gifts,place('down','Jubilee line','Enter the station',station.down,station.landing),
    place('up','Station exit','Return to the plaza',station.up,station.landing)],
  titan:[common[0],...market]
}
export function nearestPlace(list,x,z){
  let closest=null,best=Infinity
  for(const site of list){
    const d=(site.x-x)**2+(site.z-z)**2
    if(d<best){closest=site;best=d}
  }
  return closest
}

// The goal names and affordances are shared with the inspector. Index
// zero is free travel. A stall can serve more than one purpose.
export const purposes=['Cross the market','Find lunch','Find fabric','Look for a gift']
export const services=[[],['fruit','noodles'],['silk','cloth'],['copper','silk']]
// [purpose, reservation (1 based), seconds until seeking, completed visits]
export const errands={
  0:[3,0,12,0],1:[1,0,0,0],4:[3,0,0,0],5:[1,0,1.2,0],
  7:[2,0,4,0],9:[1,0,7,0],10:[2,0,10,0],11:[1,1,0,0]
}
export const serviceCode=/* wgsl */`
const SITES=array<vec2f,${market.length}>(${market.map(p=>'vec2f('+p.x+','+p.z+')').join(',')});
const USES=array<u32,${market.length}>(${market.map(p=>services.reduce((mask,s,k)=>s.includes(p.id)?mask|(1<<k):mask,0)+'u').join(',')});
// No search per step. Only a pending goal or a change of availability
// invokes this small spatial query. Reserve one browsing place per stall.
fn available(i:u32,here:vec2f,need:u32)->u32{
  var best=0u;var cost=1e5;
  for(var k=0u;k<${market.length}u;k++){
    if((USES[k]&(1u<<need))==0u||(k==0u&&city.access.x>0.)){continue;}
    var d=distance(here,SITES[k]);
    for(var j=0u;j<12u;j++){
      if(i==j){continue;}
      if(city.agendas[j].y==f32(k+1u)||distance(city.people[j].xy,SITES[k])<1.35){
        d=1e6;break;
      }
    }
    if(d<cost){cost=d;best=k+1u;}
  }
  return best;
}
`
