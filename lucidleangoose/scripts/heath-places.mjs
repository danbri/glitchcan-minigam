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
  place('noodles','Noodles','Buy food',5.84,-6.1)
]
export const places={
  wharf:[...common,coffee,gifts,place('down','Jubilee line','Enter the station',station.down,station.landing),
    place('up','Station exit','Return to the plaza',station.up,station.landing)],
  titan:[common[0],...market,place('cloth','Cloth','Browse fabrics',6.43,1.5)]
}
export function nearestPlace(list,x,z){
  let closest=null,best=Infinity
  for(const site of list){
    const d=(site.x-x)**2+(site.z-z)**2
    if(d<best){closest=site;best=d}
  }
  return closest
}
