// Lucid field values are vec4(distance, linear red, green, blue).
// Keep the support library independent of user input and the camera.
export const lucidShape = /* glsl */ `
float lcSphere(vec3 p, float r) {
  return length(p) - r;
}

float lcBox(vec3 p, vec3 halfSize) {
  vec3 d = abs(p) - halfSize;
  return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0);
}

float lcTorus(vec3 p, float majorRadius, float minorRadius) {
  return length(vec2(length(p.xz) - majorRadius, p.y)) - minorRadius;
}

// Lucid cylinders and capsules are symmetric about y=0. Their h parameter
// is the half-height of the straight section, excluding the rounded ends.
float lcCylinder(vec3 p, float h, float r) {
  vec2 d = vec2(length(p.xz) - r, abs(p.y) - h);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float lcCapsule(vec3 p, float h, float r) {
  p.y = max(abs(p.y) - h, 0.0);
  return length(p) - r;
}

// Distance to the tangent plane at the radial projection. The gradient
// vanishes at the centre, where the shortest radius is exact.
float lcEllipsoid(vec3 p, vec3 radii) {
  vec3 r = max(abs(radii), vec3(1e-6));
  vec3 q = p / r;
  float k = length(q);
  return mix(-min(r.x, min(r.y, r.z)), (k - 1.0) * k / max(length(q/r),1e-20), step(1e-6,k));
}

// A pointed cone has its tip at the origin and its base at y=-h.
// Find the nearer of the two line segments of its meridian section.
float lcCone(vec3 p, float h, float r) {
  vec2 q = vec2(length(p.xz), -p.y);
  vec2 edge = vec2(r, h);
  vec2 side = q - edge * clamp(dot(q, edge) / max(dot(edge, edge), 1e-12), 0.0, 1.0);
  vec2 base = vec2(max(q.x - r, 0.0), q.y - h);
  float d = sqrt(min(dot(base, base), dot(side, side)));
  return d * (1.0-2.0*step(q.x*h,q.y*r)*step(q.y,h));
}

// A round cone is the convex hull of the balls at y=0 and y=h.
// Slider edits can put either ball wholly inside the other.
float lcRoundCone(vec3 p, float r1, float r2, float h) {
  vec2 q = vec2(length(p.xz), p.y);
  q.y*=2.*step(0.,h)-1.; h=abs(h);
  vec2 top = q - vec2(0.0, h);

  float slope = clamp((r1-r2)/max(h,1e-8),-1.,1.);
  float cosine = sqrt(max(1.0 - slope * slope, 0.0));
  float along = dot(q, vec2(-slope, cosine));
  float d=dot(q,vec2(cosine,slope))-r1;
  d=mix(d,length(top)-r2,step(h*cosine,along));
  d=mix(d,length(q)-r1,step(along,0.));
  return mix(d,min(length(q)-r1,length(top)-r2),step(h,abs(r1-r2)));
}

float lcPlane(vec3 p, vec3 n, float h) {
  float len = length(n);
  return (len < 1e-6 ? p.y : dot(p, n) / len) + h;
}

vec4 lcUnion(vec4 a, vec4 b) { return mix(a,b,step(b.x,a.x)); }
vec4 lcIntersect(vec4 a, vec4 b) { return mix(a,b,step(a.x,b.x)); }
vec4 lcSubtract(vec4 a, vec4 b) { return vec4(max(a.x, -b.x), a.yzw); }

vec4 lcSmoothUnion(vec4 a, vec4 b, float k) {
  k=max(k,1e-9);
  float t = clamp(0.5 + 0.5 * (a.x - b.x) / k, 0.0, 1.0);
  vec4 result = mix(a, b, t);
  result.x -= k * t * (1.0 - t);
  return result;
}

vec4 lcSmoothIntersect(vec4 a, vec4 b, float k) {
  k=max(k,1e-9);
  float t = clamp(0.5 + 0.5 * (b.x - a.x) / k, 0.0, 1.0);
  vec4 result = mix(a, b, t);
  result.x += k * t * (1.0 - t);
  return result;
}

vec4 lcSmoothSubtract(vec4 a, vec4 b, float k) {
  // Preserve the base material inside the cut.
  return lcSmoothIntersect(a, vec4(-b.x, a.yzw), k);
}

// Match Lucid's GLSL and WGSL. Euler and quaternion rotations act on
// the sample point. For axis-angle the column-major matrix reverses the sign.
vec3 lcRotate(vec3 p, vec3 angles) {
  vec3 a = radians(angles);
  vec3 c = cos(a), s = -sin(a);
  p.xy = mat2(c.z, -s.z, s.z, c.z) * p.xy;
  p.zx = mat2(c.y, -s.y, s.y, c.y) * p.zx;
  p.yz = mat2(c.x, -s.x, s.x, c.x) * p.yz;
  return p;
}

vec3 lcAxis(vec3 p, vec3 axis, float angle) {
  float len = length(axis);
  if (len < 1e-6) return p;
  vec3 n = axis / len;
  float a = radians(angle);
  return mix(n * dot(n, p), p, cos(a)) - sin(a) * cross(n, p);
}

vec3 lcQuaternion(vec3 p, vec4 q) {
  float norm = dot(q, q);
  if (norm < 1e-12) return p;
  vec3 u = cross(q.xyz, p);
  return p + (2.0 / norm) * (cross(q.xyz, u) + q.w * u);
}

float lcHash(float x) {
  return fract(sin(x) * 43758.5453123);
}

// Preserve the Lucid lattice strides so displacements line up with the
// rig evaluator. Interpolate the four x-edges in parallel.
float lcNoise(vec3 p) {
  float cell = dot(floor(p), vec3(1.0, 57.0, 113.0));
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 ids = cell + vec4(0.0, 57.0, 113.0, 170.0);
  vec4 edges = mix(fract(sin(ids) * 43758.5453123),
                   fract(sin(ids + 1.0) * 43758.5453123), f.x);
  vec2 planes = mix(edges.xz, edges.yw, f.y);
  return mix(planes.x, planes.y, f.z);
}

float lcOctaves(vec3 p, int octaves, bool turbulence) {
  float sum = 0.0, weight = 0.5;
  for (int i = 0; i < 6; ++i) {
    if (i >= octaves) break;
    float sampleValue = lcNoise(p);
    sum += weight * (turbulence ? abs(2.0 * sampleValue - 1.0) : sampleValue);
    p *= 2.0;
    weight *= 0.5;
  }
  return sum;
}

float lcFbm(vec3 p, int octaves) { return lcOctaves(p, octaves, false); }
float lcTurbulence(vec3 p, int octaves) { return lcOctaves(p, octaves, true); }
`
