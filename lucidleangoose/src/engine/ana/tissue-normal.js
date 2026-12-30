// The same surface rotation travels with the SDF cage and each garment.
// Interpolate vector parts on the positive-w hemisphere. A missing or
// faded binding tends to identity and preserves the input normal length.
export const tissueNormalWGSL = `
fn tissueNormal(n:vec3f,q:vec3f)->vec3f{
 let w=sqrt(max(0.,1.-dot(q,q)));
 return n+2.*cross(q,w*n+cross(q,n));
}
`
