import{U as L}from"./three.module-CwhKuCZI.js";import{F as U,M as j,a as G,d as W}from"./splat-formats-Cgr8y_l7.js";import{ap as O,a3 as H,v as X,m as Z,o as J,Z as K,n as Q,c as Y,a as $,V as C,D as ee,aq as te,ar as ae,as as re,at as ie}from"./three.core-_ihabr3U.js";const ne=`
  #include <fog_pars_vertex>
  uniform highp usampler2D sortedIds;
  uniform highp sampler2D gaussians;
  uniform vec4 viewportPx;
  uniform int cloudSize;
  varying vec2 localSigma;
  varying vec4 paint;

  vec3 rotateBy(vec4 q, vec3 v) {
    return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v);
  }

  // Differentiate perspective division along each transformed 1σ axis.
  vec2 derivative(mat4 mvp, vec4 clip, vec3 axis) {
    vec4 d = mvp * vec4(axis, 0.);
    return (d.xy - d.w * (clip.xy / clip.w)) * (0.5 * viewportPx.zw / clip.w);
  }

  void main() {
    int slot = 256*gl_InstanceID + gl_VertexID/4;
    if(slot >= cloudSize){
      gl_Position = vec4(0.,0.,2.,1.);
      return;
    }
    int id = int(texelFetch(sortedIds, ivec2(slot % 1024, slot / 1024), 0).r);
    ivec2 uv0 = ivec2((id % 256) * 4, id / 256);
    // Expired mist can cover a lot of screen as it diffuses. Skip fully
    // transparent records before expanding their projected ellipses.
    paint = texelFetch(gaussians, uv0 + ivec2(3,0), 0);
    if (paint.a <= 0.) {
      gl_Position = vec4(0.,0.,2.,1.);
      return;
    }
    vec3 center = texelFetch(gaussians, uv0, 0).xyz;
    vec4 mvPosition = modelViewMatrix * vec4(center, 1.);
    vec4 clip = projectionMatrix * mvPosition;
    if (clip.w <= 0. || abs(clip.z) > clip.w) {
      gl_Position = vec4(0., 0., 2., 1.);
      return;
    }
    vec4 q = texelFetch(gaussians, uv0 + ivec2(1,0), 0);
    q = dot(q,q) > 1.e-12 ? normalize(q) : vec4(0.,0.,0.,1.);
    vec3 sigma = texelFetch(gaussians, uv0 + ivec2(2,0), 0).xyz;
    mat4 mvp = projectionMatrix * modelViewMatrix;
    vec2 x = derivative(mvp, clip, rotateBy(q, vec3(sigma.x, 0., 0.)));
    vec2 y = derivative(mvp, clip, rotateBy(q, vec3(0., sigma.y, 0.)));
    vec2 z = derivative(mvp, clip, rotateBy(q, vec3(0., 0., sigma.z)));

    // Factor the screen covariance with Cholesky. A small low-pass filter
    // keeps the ellipse positive definite even for edge-on surfels.
    mat2 cov = outerProduct(x,x) + outerProduct(y,y) + outerProduct(z,z) + mat2(0.13);
    float a = sqrt(cov[0][0]);
    float b = cov[0][1] / a;
    float c = sqrt(max(0.001, cov[1][1] - b*b));
    localSigma = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1) * 6. - 3.;
    vec2 pixel = mat2(a, b, 0., c) * localSigma;
    gl_Position = clip + vec4(2. * pixel * clip.w / viewportPx.zw, 0., 0.);
    #include <fog_vertex>
  }
`,oe=`
  #include <fog_pars_fragment>
  uniform float opacity;
  varying vec2 localSigma;
  varying vec4 paint;
  void main() {
    float r2 = dot(localSigma, localSigma);
    if (r2 > 9.) discard;
    gl_FragColor = sRGBTransferEOTF(paint);
    gl_FragColor.a *= opacity * exp(-0.5 * r2);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;function se(f,n){const l=new Uint32Array(8192),m=new Float32Array(f),c=new Uint16Array(f);return(v,I)=>{let r=1/0,g=-1/0;for(let o=0,h=0;o<f;o++,h+=16)m[o]=I.x*v[h]+I.y*v[h+1]+I.z*v[h+2],r=Math.min(r,m[o]),g=Math.max(g,m[o]);const P=(l.length-1)/(g-r||1);l.fill(0);for(let o=0;o<f;o++)c[o]=(m[o]-r)*P,l[c[o]]++;for(let o=0,h=0;o<l.length;o++){const x=l[o];l[o]=h,h+=x}for(let o=0;o<f;o++)n[l[c[o]]++]=o}}function N(f,n){const l=Math.ceil(f/(n?1024:256)),m=n?new Uint32Array(1024*l):new Float32Array(4096*l);return new ee(m,1024,l,n?te:ae,n?re:ie)}function T(f){const n=f?.data??f;if(!(n instanceof Float32Array||Array.isArray(n))||!n.length||n.length%U)throw new TypeError("Expected a flat array of 14 floats per Gaussian");if(Array.isArray(n)&&!n.every(Number.isFinite))throw new TypeError("Expected numeric splat fields");return n instanceof Float32Array?n:new Float32Array(n)}function ce(f,{opacity:n=1,toneMapped:l=!1}={}){const m=T(f),c=m.length/U;if(c>j)throw new RangeError("Split large clouds into tiles of <= 1,048,576 splats");const v=N(c,!1),I=N(c,!0),r=v.image.data,g=new O,P=new Uint16Array(256*6);for(let w=0;w<256;w++){const e=w*4;P.set([e,e+1,e+2,e+2,e+1,e+3],w*6)}g.setIndex(new H(P,1)),g.instanceCount=Math.ceil(c/256),g.boundingSphere=new X,g.boundingBox=new Z;const o={...K.clone(L.fog),cloudSize:{value:c},viewportPx:{value:new J},gaussians:{value:v},sortedIds:{value:I},opacity:{value:n}},h=new Q({uniforms:o,vertexShader:ne,fragmentShader:oe,fog:!0,toneMapped:l,transparent:!0,depthWrite:!1,opacity:n});h.addEventListener("dispose",()=>{v.dispose(),I.dispose()});const x=new Y(g,h),D=new $,B=new C,V=new C,k=se(c,I.image.data);let q=!0;return x.splatCount=c,x.setData=w=>{const e=T(w);if(e.length!==c*U)throw new RangeError("Splat count changed, create a new mesh");let S=1/0,i=1/0,d=1/0,p=-1/0,y=-1/0,F=-1/0,_=0;for(let a=0;a<e.length;a+=14){const t=e[a],s=e[a+1],M=e[a+2],z=e[a+7],b=e[a+8],A=e[a+9];if(z<0||b<0||A<0)throw new RangeError("Negative splat deviation");if(!Number.isFinite(t+s+M+(z+b+A)+(e[a+3]+e[a+4]+e[a+5]+e[a+6])+(e[a+10]+e[a+11]+e[a+12]+e[a+13])))throw new TypeError("Non-finite splat field");S=Math.min(S,t),i=Math.min(i,s),d=Math.min(d,M),p=Math.max(p,t),y=Math.max(y,s),F=Math.max(F,M),_=Math.max(_,z,b,A)}const u=g.boundingBox;u.min.set(S,i,d),u.max.set(p,y,F);for(let a=0,t=0;a<e.length;a+=14,t+=16)r[t]=e[a],r[t+1]=e[a+1],r[t+2]=e[a+2],r[t+4]=e[a+3],r[t+5]=e[a+4],r[t+6]=e[a+5],r[t+7]=e[a+6],r[t+8]=e[a+7],r[t+9]=e[a+8],r[t+10]=e[a+9],r[t+12]=e[a+10],r[t+13]=e[a+11],r[t+14]=e[a+12],r[t+15]=e[a+13];return u.expandByScalar(3*_).getBoundingSphere(g.boundingSphere),v.clearUpdateRanges(),v.addUpdateRange(0,c*16),v.needsUpdate=!0,q=!0,x},x.setRange=(w,e,S)=>{const i=T(w);if(i.length!==c*U)throw new RangeError("Splat count changed, create a new mesh");if(e<=0&&S>=c)return x.setData(i);if(!(S>0))return x;const d=g.boundingBox;let p=0;for(let a=e,t=e*14,s=e*16;a<e+S;a++,t+=14,s+=16){const M=i[t],z=i[t+1],b=i[t+2],A=i[t+7],E=i[t+8],R=i[t+9];if(A<0||E<0||R<0)throw new RangeError("Negative splat deviation");if(!Number.isFinite(M+z+b+(A+E+R)+(i[t+3]+i[t+4]+i[t+5]+i[t+6])+(i[t+10]+i[t+11]+i[t+12]+i[t+13])))throw new TypeError("Non-finite splat field");p=Math.max(p,A,E,R),M-3*p<d.min.x&&(d.min.x=M-3*p),z-3*p<d.min.y&&(d.min.y=z-3*p),b-3*p<d.min.z&&(d.min.z=b-3*p),M+3*p>d.max.x&&(d.max.x=M+3*p),z+3*p>d.max.y&&(d.max.y=z+3*p),b+3*p>d.max.z&&(d.max.z=b+3*p),r[s]=M,r[s+1]=z,r[s+2]=b,r[s+4]=i[t+3],r[s+5]=i[t+4],r[s+6]=i[t+5],r[s+7]=i[t+6],r[s+8]=A,r[s+9]=E,r[s+10]=R,r[s+12]=i[t+10],r[s+13]=i[t+11],r[s+14]=i[t+12],r[s+15]=i[t+13]}d.getBoundingSphere(g.boundingSphere);const y=v.updateRanges,F=e*16,_=(e+S)*16,u=y[y.length-1];if(u&&F<=u.start+u.count&&_>=u.start){const a=Math.max(_,u.start+u.count);u.start=Math.min(F,u.start),u.count=a-u.start}else if(y.length>=64){let a=F,t=_;for(const s of y)a=Math.min(a,s.start),t=Math.max(t,s.start+s.count);y.length=1,y[0].start=a,y[0].count=t-a}else v.addUpdateRange(F,_-F);return v.needsUpdate=!0,q=!0,x},x.onBeforeRender=(w,e,S)=>{w.getCurrentViewport(o.viewportPx.value),o.opacity.value=h.opacity,D.multiplyMatrices(S.matrixWorldInverse,x.matrixWorld);const i=D.elements;B.set(i[2],i[6],i[10]).normalize(),(q||V.distanceToSquared(B)>1e-10)&&(k(r,B),I.needsUpdate=!0,V.copy(B),q=!1)},x.setData(m)}async function fe(f,n={}){const l=await fetch(f,{signal:n.signal});if(!l.ok)throw new Error("Splat request failed with HTTP "+l.status);const m=n.format??String(f).split(/[?#]/)[0].split(".").pop().toLowerCase();let c;if(m==="ply")c=G(await l.arrayBuffer(),n);else if(m==="splat")c=W(await l.arrayBuffer(),n);else if(m==="json")c=await l.json();else throw new Error("Unsupported splat format "+m);return ce(c,n)}export{ce as c,fe as l};
