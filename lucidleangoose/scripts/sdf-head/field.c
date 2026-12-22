// The analytic head on the CPU, for pictures and checks: the same field as model.py. Built by field.py. Distances of primitives and the smooth minimum: Inigo Quilez (MIT).
#include <math.h>
#define N7 7
typedef struct { int type, cut, after, a, b; float k; } Op; // a, b: primitives (b < 0: middle)
typedef struct { float v[9], M[9], reach; } Prim; // ellipsoid: middle, radii, rows of the turn. cone: ends, radii
typedef struct { int nop, nprim, nbump; const Op *op; const Prim *prim; const Prim *bump; const float *amp; float eye, R, up[7], low[7], shell[8], crease[5], fold[4], lidk[2], mu[4], ml[4], mk; } Head;
static inline float smin(float a, float b, float k) { float h = fmaxf(k - fabsf(a - b), 0.f) / k; return fminf(a, b) - h * h * k * .25f; }
static inline float smax(float a, float b, float k) { return -smin(-a, -b, k); }
static inline float ell(const Prim *q, const float *p) { float x = p[0] - q->v[0], y = p[1] - q->v[1], z = p[2] - q->v[2]; const float *M = q->M, *r = q->v + 3; float a = (M[0] * x + M[1] * y + M[2] * z) / r[0], b = (M[3] * x + M[4] * y + M[5] * z) / r[1], c = (M[6] * x + M[7] * y + M[8] * z) / r[2];
  float k0 = sqrtf(a * a + b * b + c * c + 1e-9f), s = a * a / (r[0] * r[0]) + b * b / (r[1] * r[1]) + c * c / (r[2] * r[2]); return k0 * (k0 - 1.f) / sqrtf(s + 1e-12f); }
static inline float cone(const Prim *q, const float *p) { const float *v = q->v; float bx = v[3] - v[0], by = v[4] - v[1], bz = v[5] - v[2], r1 = v[6], r2 = v[7], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il = 1.f / l2, px = p[0] - v[0], py = p[1] - v[1], pz = p[2] - v[2], y = px * bx + py * by + pz * bz, z = y - l2;
  float cx = px * l2 - bx * y, cy = py * l2 - by * y, cz = pz * l2 - bz * y, x2 = cx * cx + cy * cy + cz * cz, y2 = y * y * l2, z2 = z * z * l2, k = copysignf(rr * rr * x2, rr); if (copysignf(a2 * z2, z) > k) return sqrtf(x2 + z2) * il - r2; if (copysignf(a2 * y2, y) < k) return sqrtf(x2 + y2) * il - r1; return (sqrtf(x2 * a2 * il) + y * rr) * il - r1; }
static inline float poly(const float *c, int n, float x) { float v = 0; for (int i = n - 1; i >= 0; i--) v = v * x + c[i]; return v; }
float field(const Head *h, const float *p) {
  float f = 1e9f, hill = 0; const float *sh = h->shell;
  for (int after = 0; after < 2; after++) {
    for (int i = 0; i < h->nop; i++) { const Op *o = h->op + i; if (o->after != after) continue; const Prim *a = h->prim + o->a; float d = o->type ? cone(a, p) : ell(a, p); if (o->b >= 0) { const Prim *b = h->prim + o->b; d = smin(d, o->type ? cone(b, p) : ell(b, p), o->k); } f = f > 1e8f ? d : o->cut ? smax(f, -d, o->k) : smin(f, d, o->k); }
    if (after) break;
    for (int s = 0; s < 2; s++) { float x = p[0], y = p[1], z = (s ? -p[2] : p[2]) - h->eye, rho = sqrtf(x * x + y * y + z * z + 1e-3f); if (rho > 40.f) continue; float t = z / rho, el = atan2f(y, fmaxf(x, .5f));
      float ball = rho - (h->R + poly(sh, 5, t) + el * (sh[5] + sh[6] * t) + el * el * sh[7]); ball = fmaxf(ball, 4.f - x); f = smin(f, ball, h->lidk[0]);
      float e = (el - poly(h->crease, 5, t)) / h->fold[1], w = (t - h->fold[2]) / h->fold[3], q = (rho - h->R - 2.f) / 6.f; w *= w; hill += h->fold[0] * expf(-e * e - w * w - q * q);
      float g = fminf(smin(poly(h->up, N7, t) - el, el - poly(h->low, N7, t), .06f) * h->R, x); f = smax(f, g, h->lidk[1]); }
    for (int i = 0; i < h->nbump; i++) { const Prim *q = h->bump + i; float x = p[0] - q->v[0], y = p[1] - q->v[1], z = p[2] - q->v[2]; if (x * x + y * y + z * z > q->reach) continue; const float *M = q->M, *r = q->v + 3; float a = (M[0] * x + M[1] * y + M[2] * z) / r[0], b = (M[3] * x + M[4] * y + M[5] * z) / r[1], c = (M[6] * x + M[7] * y + M[8] * z) / r[2]; hill += h->amp[i] * expf(-a * a - b * b - c * c); }
    f += hill;
  }
  float z2 = p[2] / 25.f; z2 *= z2; float g = smin(poly(h->mu, 4, z2) - p[1], p[1] - poly(h->ml, 4, z2), .6f); return smax(f, fminf(g, p[0] - 8.f), h->mk);
}
void fields(const Head *h, const float *p, int n, float *out) { for (int i = 0; i < n; i++) out[i] = field(h, p + 3 * i); }
void slopes(const Head *h, const float *p, int n, float *out) { const float e = .05f; static const float K[4][3] = {{1, -1, -1}, {-1, -1, 1}, {-1, 1, -1}, {1, 1, 1}};
  for (int i = 0; i < n; i++) { float g[3] = {0, 0, 0}; for (int k = 0; k < 4; k++) { float q[3]; for (int c = 0; c < 3; c++) q[c] = p[3 * i + c] + e * K[k][c]; float v = field(h, q); for (int c = 0; c < 3; c++) g[c] += v * K[k][c]; } for (int c = 0; c < 3; c++) out[3 * i + c] = g[c] / (4 * e); } }
// o: eye. d: n unit ways. t: result, or 1e9. evals: number of field values.
long march(const Head *h, const float *o, const float *d, int n, float scale, float *t, int *steps) { long evals = 0; const float mid[3] = {-60, -40, 0};
  for (int i = 0; i < n; i++) { const float *w = d + 3 * i; float b = 0, c = -165.f * 165.f; for (int k = 0; k < 3; k++) { float m = mid[k] - o[k]; b += m * w[k]; c += m * m; } float q = b * b - c; t[i] = 1e9f; steps[i] = 0; if (q <= 0) continue; q = sqrtf(q); float s = b - q, end = b + q;
    for (int j = 0; j < 220 && s < end; j++) { float p[3] = {o[0] + s * w[0], o[1] + s * w[1], o[2] + s * w[2]}, v = field(h, p); evals++; steps[i]++; if (v < .01f) { t[i] = s; break; } s += v * scale; } }
  return evals; }
