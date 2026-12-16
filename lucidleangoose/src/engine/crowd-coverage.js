// Both field and mesh must use positions in the crowd root's metre frame.
// Project along the eye ray to a nearby plane in that frame. Surfaces
// drawn at slightly different depths then usually sample the same cell.
export const crowdCoverage = /* wgsl */ `
fn crowdSample(p:vec3f,eye:vec3f)->f32{
 let ray=p-eye;
 let a=abs(ray);
 let k=select(select(0u,1u,a.y>a.x),2u,a.z>max(a.x,a.y));
 let cell=exp2(ceil(log2(max(.002,.0008*length(ray)))));
 let spacing=64.*cell;
 let plane=floor(p[k]/spacing+.5)*spacing;
 var q=p+ray*((plane-p[k])/ray[k]);
 q[k]=plane+.5*cell;
 return fract(sin(dot(floor(q/cell),vec3f(12.9898,78.233,37.719)))*43758.5453);
}
`
