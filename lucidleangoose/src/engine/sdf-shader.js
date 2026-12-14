// Draw the back faces of a tight box. This also works from inside the volume.
export const vertexShader = /* glsl */ `
  varying vec3 vExit;
  varying vec3 vOrigin;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.);
    vExit = position;
    vec2 origin = isOrthographic ? view.xy : vec2(0.);
    vOrigin = (inverse(modelViewMatrix) * vec4(origin, 0., 1.)).xyz;
    gl_Position = projectionMatrix * view;
  }
`

export function fragmentShader(field) {
  return /* glsl */ `
    varying vec3 vExit;
    varying vec3 vOrigin;
    uniform mat4 projectionMatrix, modelViewMatrix;
    uniform mat3 normalMatrix;
    uniform vec4 fields[${field.data.length / 4}];
    uniform vec3 lower, upper, sun;
    uniform float epsilon, glow, ambient;
    uniform int steps;
    #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
      uniform float logDepthBufFC;
    #endif
    #ifdef USE_FOG
      uniform vec3 fogColor;
      uniform float fogDensity, fogNear, fogFar;
    #endif

    vec3 localPoint(vec3 p, vec4 transform, vec4 q) {
      vec3 v = (p-transform.xyz)/transform.w;
      return v + 2.*cross(q.xyz, cross(q.xyz,v) + q.w*v);
    }
    float sd_sphere(vec3 p, vec4 s) { return length(p)-s.x; }
    float sd_ellipsoid(vec3 p, vec4 s) { return (length(p/s.xyz)-1.)*s.w; }
    float sd_box(vec3 p, vec4 s) {
      vec3 d = abs(p)-s.xyz+s.w;
      return length(max(d,0.)) + min(max(d.x,max(d.y,d.z)),0.) - s.w;
    }
    float sd_torus(vec3 p, vec4 s) { return length(vec2(length(p.xz)-s.x,p.y))-s.y; }
    float sd_capsule(vec3 p, vec4 s) {
      p.y -= clamp(p.y,-s.y,s.y);
      return length(p)-s.x;
    }
    float sd_cylinder(vec3 p, vec4 s) {
      vec2 d = vec2(length(p.xz),abs(p.y))-s.xy;
      return length(max(d,0.)) + min(max(d.x,d.y),0.);
    }
    vec4 op_union(vec4 a, vec4 b) { return a.w < b.w ? a : b; }
    vec4 op_intersect(vec4 a, vec4 b) { return a.w > b.w ? a : b; }
    vec4 op_subtract(vec4 a, vec4 b) { return vec4(a.rgb,max(a.w,-b.w)); }
    vec4 op_smoothUnion(vec4 a, vec4 b, float k) {
      float h = clamp(.5+.5*(b.w-a.w)/k, 0.,1.);
      vec4 result = mix(b,a,h);
      result.w -= k*h*(1.-h);
      return result;
    }
    vec4 field(vec3 p) { return ${field.expression}; }
    vec3 gradient(vec3 p) {
      vec3 n = vec3(0.);
      for(int i=0;i<4;i++){
        vec3 v = vec3(i==0||i==3 ? 1.:-1., i<2 ? 1.:-1., (i%2)==0 ? 1.:-1.);
        n += v * field(p + epsilon*v).w;
      }
      return n;
    }
    void main() {
      vec3 ro = vOrigin;
      float end = length(vExit-ro);
      vec3 rd = (vExit-ro)/end;
      vec3 inv = 1./mix(rd, vec3(1e-9), lessThan(abs(rd),vec3(1e-9)));
      vec3 entry = min((lower-ro)*inv, (upper-ro)*inv);
      #ifdef USE_REVERSED_DEPTH_BUFFER
        float nearNDC = 1.;
      #else
        float nearNDC = -1.;
      #endif
      float nearZ = (nearNDC * projectionMatrix[3][3] - projectionMatrix[3][2])
                  / (projectionMatrix[2][2] - nearNDC * projectionMatrix[2][3]);
      float t = max(max(entry.x, entry.y), max(entry.z, nearZ / (mat3(modelViewMatrix)*rd).z));
      vec4 result;
      vec3 p;
      bool hit = false;
      for(int i=0; i<steps && t<=end; ++i) {
        p = ro+rd*t;
        result = field(p);
        if(abs(result.w)<epsilon) { hit=true; break; }
        t += abs(result.w);
      }
      if(!hit) discard;

      // Write the actual intersection, so regular meshes and transparent
      // layers can be in front of, inside, or behind this volume.
      vec4 view = modelViewMatrix*vec4(p,1.);
      vec4 clip = projectionMatrix*view;
      #ifdef USE_REVERSED_DEPTH_BUFFER
        gl_FragDepth = clip.z/clip.w;
      #else
        gl_FragDepth = .5+.5*clip.z/clip.w;
        #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
          if(!isOrthographic) gl_FragDepth = log2(1.+clip.w)*logDepthBufFC*.5;
        #endif
      #endif
      mat3 toWorld = transpose(mat3(viewMatrix));
      vec3 localNormal = normalize(gradient(p));
      vec3 N = normalize(toWorld * (normalMatrix * localNormal));
      vec3 V = normalize(-toWorld * (mat3(modelViewMatrix) * rd));
      if(dot(N,V)<0.) N = -N;
      float rim = pow(1.-clamp(dot(N,V),0.,1.),3.);
      float lit = max(dot(N,sun),0.);
      float spec = pow(max(dot(N, normalize(sun+V)),0.),42.);
      vec3 sky = mix(vec3(.52,.43,.43),vec3(.94,1.,1.14), N.y*.5+.5);
      // A single outward distance probe darkens contacts between nearby parts.
      float reach = .052*length(upper-lower);
      float visibility = clamp(field(p+localNormal*reach).w/reach,0.,1.);
      vec3 rgb = result.rgb*(glow+ambient*sky+lit*vec3(1.18,1.08,.94));
      rgb += spec*lit*.36 + rim*.16*sky;
      rgb *= .50+.50*visibility;
      gl_FragColor = vec4(rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float vFogDepth = -view.z;
      #include <fog_fragment>
    }
  `
}
