// The analytic head on the CPU, for pictures, checks and least squares. Built by field.py, which also says what each part is.
// Distances to an ellipsoid and a round cone and the polynomial smooth minimum: Inigo Quilez, https://iquilezles.org/articles/distfunctions/ (MIT).
#include <math.h>
#include <string.h>
typedef double R;
enum { SLOT = 9, UP = 0, LOW = 7, SHELL = 14, CREASE = 22, FOLD = 27, LIDK = 31, NLID = 33, NMOUTH = 15 }; // mouth: 7 upper curve, 7 lower curve, k
typedef struct { int type, cut, after, a, b, kidx, hold; R k; } Op;                 // a, b: shapes; b < 0: no mirror image; hold: one tube with the next one, which joins for both
typedef struct { R v[SLOT], M[9], reach; int idx[SLOT]; R sgn[SLOT]; } Prim;        // ellipsoid: middle, radii, turn. cone: ends, radii. idx: place in the parameter list or -1
typedef struct { R v[NLID]; int idx[NLID]; } Lid;
typedef struct { int nop, nbump; const Op *op; const Prim *prim; const Prim *bump; const R *amp; const int *ampidx; R eye, rad; Lid lid[2]; R mouth[NMOUTH]; int midx[NMOUTH]; const Prim *primD, *bumpD; } Head; // primD: each shape with each number a little less and a little more
static inline R smin(R a, R b, R k) { R h = fmax(k - fabs(a - b), 0.) / k; return fmin(a, b) - h * h * k * .25; }
static inline R smax(R a, R b, R k) { return -smin(-a, -b, k); }
static inline R sminD(R a, R b, R k, R *da, R *db, R *dk) { R d = fabs(a - b), h = fmax(k - d, 0.) / k; if (a < b) { *da = 1 - h / 2; *db = h / 2; } else { *da = h / 2; *db = 1 - h / 2; } *dk = -(2 * h * d / k + h * h) / 4; return fmin(a, b) - h * h * k * .25; }
static inline R ell(const Prim *q, const R *p) { R x = p[0] - q->v[0], y = p[1] - q->v[1], z = p[2] - q->v[2]; const R *M = q->M, *r = q->v + 3; R a = (M[0] * x + M[1] * y + M[2] * z) / r[0], b = (M[3] * x + M[4] * y + M[5] * z) / r[1], c = (M[6] * x + M[7] * y + M[8] * z) / r[2];
  R k0 = sqrt(a * a + b * b + c * c + 1e-9), s = a * a / (r[0] * r[0]) + b * b / (r[1] * r[1]) + c * c / (r[2] * r[2]); return k0 * (k0 - 1.) / sqrt(s + 1e-12); }
static inline R cone(const Prim *q, const R *p) { const R *v = q->v; R bx = v[3] - v[0], by = v[4] - v[1], bz = v[5] - v[2], r1 = v[6], r2 = v[7], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il = 1. / l2, px = p[0] - v[0], py = p[1] - v[1], pz = p[2] - v[2], y = px * bx + py * by + pz * bz, z = y - l2;
  R cx = px * l2 - bx * y, cy = py * l2 - by * y, cz = pz * l2 - bz * y, x2 = cx * cx + cy * cy + cz * cz, y2 = y * y * l2, z2 = z * z * l2, k = copysign(rr * rr * x2, rr); if (copysign(a2 * z2, z) > k) return sqrt(x2 + z2) * il - r2; if (copysign(a2 * y2, y) < k) return sqrt(x2 + y2) * il - r1; return (sqrt(x2 * a2 * il) + y * rr) * il - r1; }
static inline R shape(int type, const Prim *q, const R *p) { return type ? cone(q, p) : ell(q, p); }
static inline R hillOf(const Prim *q, const R *p) { R x = p[0] - q->v[0], y = p[1] - q->v[1], z = p[2] - q->v[2]; if (x * x + y * y + z * z > q->reach) return 0; const R *M = q->M, *r = q->v + 3; R a = (M[0] * x + M[1] * y + M[2] * z) / r[0], b = (M[3] * x + M[4] * y + M[5] * z) / r[1], c = (M[6] * x + M[7] * y + M[8] * z) / r[2]; return exp(-a * a - b * b - c * c); }
static inline R poly(const R *c, int n, R x) { R v = 0; for (int i = n - 1; i >= 0; i--) v = v * x + c[i]; return v; }
/** One lid: joins the shell to f, adds the crease to hill, cuts the opening. */
static R lidOf(const Head *h, const R *l, int s, const R *p, R f, R *hill) {
  R x = p[0], y = p[1], z = (s ? -p[2] : p[2]) - h->eye, rho = sqrt(x * x + y * y + z * z + 1e-3); if (rho > 40.) return f; R t = z / rho, el = atan2(y, fmax(x, .5)); const R *sh = l + SHELL;
  R ball = rho - (h->rad + poly(sh, 5, t) + (1 - t * t) * (1 - t * t) * (el * (sh[5] + sh[6] * t) + el * el * sh[7])); ball = fmax(ball, -5. - x); f = smin(f, ball, l[LIDK]);
  R e = (el - poly(l + CREASE, 5, t)) / l[FOLD + 1], w = (t - l[FOLD + 2]) / l[FOLD + 3], q = (rho - h->rad - 2.) / 6.; w *= w; *hill += l[FOLD] * exp(-e * e - w * w - q * q);
  R g = fmin(smin(poly(l + UP, 7, t) - el, el - poly(l + LOW, 7, t), .06) * h->rad, fmin(x, 4. * h->rad * fmin(t + .7, .94 - t))) - .55 * fmax(0., rho - h->rad - 1.6); return smax(f, g, l[LIDK + 1]); }
static inline R mouthCut(const R *m, const R *p) { R z = fmin(fmax(p[2] / 25., -1.14), 1.14); return fmin(smin(poly(m, 7, z) - p[1], p[1] - poly(m + 7, 7, z), .6) - 2. * fmax(fabs(p[2]) - 28.5, 0.), p[0] - 8.); }
R field(const Head *h, const R *p) {
  R f = 1e9, hill = 0, tube = 1e9;
  for (int after = 0; after < 2; after++) {
    for (int i = 0; i < h->nop; i++) { const Op *o = h->op + i; if (o->after != after) continue; R d = shape(o->type, h->prim + o->a, p); if (o->b >= 0) d = smin(d, shape(o->type, h->prim + o->b, p), o->k); if (tube < 1e8) d = smin(d, tube, 1.); if (o->hold) { tube = d; continue; } tube = 1e9; f = f > 1e8 ? d : o->cut ? smax(f, -d, o->k) : smin(f, d, o->k); }
    if (after) break;
    for (int s = 0; s < 2; s++) f = lidOf(h, h->lid[s].v, s, p, f, &hill);
    for (int i = 0; i < h->nbump; i++) hill += h->amp[i] * hillOf(h->bump + i, p);
    f += hill; }
  return smax(f, mouthCut(h->mouth, p), h->mouth[14]); }
/** Field and its derivative by each parameter, added with weight w to row g; the list of touched places goes to on. */
static R sweep(const Head *h, const R *p, R w, R *g, int *on, int *non, char *seen) {
#define ADD(i, v) { int _i = (i); if (_i >= 0) { if (!seen[_i]) { seen[_i] = 1; on[(*non)++] = _i; } g[_i] += (v); } }
  R f = 1e9, hill = 0, dA[256], dB[256], dF[256], dD[256], dK[256], dP[256], before[2], keep[3]; int n = h->nop, win[256], last = -1; R tube = 1e9;
  R lidW[2] = {1, 1};
  for (int after = 0; after < 2; after++) {
    for (int i = 0; i < n; i++) { const Op *o = h->op + i; if (o->after != after) continue; R d = shape(o->type, h->prim + o->a, p); dA[i] = 1; dB[i] = dP[i] = 0; if (o->b >= 0) d = sminD(d, shape(o->type, h->prim + o->b, p), o->k, dA + i, dB + i, dP + i);
      win[i] = i; if (last >= 0) { if (tube < d) { win[i] = last; dA[i] = dA[last]; dB[i] = dB[last]; dP[i] = 0; } d = smin(d, tube, 1.); } // the nearer piece alone takes the change if (o->hold) { tube = d; last = win[i]; dF[i] = 1; dD[i] = dK[i] = 0; continue; } tube = 1e9; last = -1;
      if (f > 1e8) { f = d; dF[i] = 0; dD[i] = 1; dK[i] = 0; } else if (o->cut) { R k; f = -sminD(-f, d, o->k, dF + i, dD + i, &k); dD[i] = -dD[i]; dK[i] = -k; } else f = sminD(f, d, o->k, dF + i, dD + i, dK + i); }
    if (after) break;
    for (int s = 0; s < 2; s++) { before[s] = f; R e = 1e-4, a = 0; R up = lidOf(h, h->lid[s].v, s, p, f + e, &a), dn = lidOf(h, h->lid[s].v, s, p, f - e, &a); lidW[s] = (up - dn) / (2 * e); f = lidOf(h, h->lid[s].v, s, p, f, &hill); }
    for (int i = 0; i < h->nbump; i++) hill += h->amp[i] * hillOf(h->bump + i, p);
    f += hill; }
  R c = mouthCut(h->mouth, p), df, dc, dk, out = -sminD(-f, -c, h->mouth[14], &df, &dc, &dk);
  if (dc > 0 && c > -5) { for (int j = 0; j < 14; j++) if (h->midx[j] >= 0) { R m[NMOUTH]; memcpy(m, h->mouth, sizeof m); m[j] += 1e-4; R u = mouthCut(m, p); m[j] -= 2e-4; ADD(h->midx[j], w * dc * (u - mouthCut(m, p)) / 2e-4); } ADD(h->midx[14], w * -dk); }
  R W = w * df;
  for (int after = 1; after >= 0; after--) {
    if (!after && fabs(W) > 1e-9) {
      for (int i = 0; i < h->nbump; i++) { const Prim *q = h->bump + i; R v = hillOf(q, p); if (v < 1e-6) continue; ADD(h->ampidx[i], W * v); for (int j = 0; j < SLOT; j++) if (q->idx[j] >= 0) { const Prim *d = h->bumpD + 2 * (SLOT * i + j); ADD(q->idx[j], W * h->amp[i] * q->sgn[j] * (hillOf(d + 1, p) - hillOf(d, p)) / (d[1].v[j] - d[0].v[j])); } }
      R V = W; for (int s = 1; s >= 0; s--) { R z = (s ? -p[2] : p[2]) - h->eye; if (p[0] * p[0] + p[1] * p[1] + z * z < 1600.) for (int j = 0; j < NLID; j++) if (h->lid[s].idx[j] >= 0) { R l[NLID], e = j >= LIDK || (j >= SHELL && j < CREASE) || j == FOLD ? 1e-3 : 1e-5, a = 0, b = 0; memcpy(l, h->lid[s].v, sizeof l); l[j] += e; R u = lidOf(h, l, s, p, before[s], &a); l[j] -= 2 * e; R d = lidOf(h, l, s, p, before[s], &b); ADD(h->lid[s].idx[j], (V * (u - d) + W * (a - b)) / (2 * e)); } V *= lidW[s]; } W = V; }
    for (int i = n - 1; i >= 0; i--) { const Op *o = h->op + i; if (o->after != after) continue; const Op *t = h->op + win[i]; R d = W * dD[i]; if (fabs(d) > 1e-6) for (int side = 0; side < 2; side++) { int q = side ? t->b : t->a; R u = d * (side ? dB[i] : dA[i]); if (q < 0 || fabs(u) < 1e-6) continue; const Prim *m = h->prim + q; for (int j = 0; j < SLOT; j++) if (m->idx[j] >= 0) { const Prim *e = h->primD + 2 * (SLOT * q + j); ADD(m->idx[j], u * m->sgn[j] * (shape(t->type, e + 1, p) - shape(t->type, e, p)) / (e[1].v[j] - e[0].v[j])); } }
      if (o->kidx >= 0) ADD(o->kidx, W * dK[i] + d * dP[i]); W *= dF[i]; } }
  return out; }
/** Normal equations. Each of the n rows is the sum of m field values with weights c, less the wanted value y. Returns the sum of squares; huber: width in weighted units; less than 0: the row counts only while the value is too small. */
R normal(const Head *h, int np, int n, int m, const R *p, const R *c, const R *y, const R *huber, R *A, R *b, R *res) {
  static R g[8192]; static int on[8192]; static char seen[8192]; R cost = 0;
  for (int i = 0; i < n; i++) { int non = 0; R r = -y[i]; for (int k = 0; k < m; k++) { R w = c[m * i + k]; if (w) r += w * sweep(h, p + 3 * (m * i + k), w, g, on, &non, seen); } res[i] = r; R hu = fabs(huber[i]), a = huber[i] < 0 && r > 0 ? 0 : fabs(r), q = huber[i] < 0 && r > 0 ? 0 : a > hu ? hu / a : 1; cost += a > hu ? hu * (2 * a - hu) : a * a;
    for (int s = 0; s < non; s++) { R u = q * g[on[s]]; b[on[s]] += u * r; R *row = A + (long)np * on[s]; for (int t = 0; t < non; t++) row[on[t]] += u * g[on[t]]; } for (int s = 0; s < non; s++) { g[on[s]] = 0; seen[on[s]] = 0; } }
  return cost; }
R cost(const Head *h, int n, int m, const R *p, const R *c, const R *y, const R *huber) { R s = 0; for (int i = 0; i < n; i++) { R r = -y[i]; for (int k = 0; k < m; k++) if (c[m * i + k]) r += c[m * i + k] * field(h, p + 3 * (m * i + k)); R hu = fabs(huber[i]), a = huber[i] < 0 && r > 0 ? 0 : fabs(r); s += a > hu ? hu * (2 * a - hu) : a * a; } return s; }
void fields(const Head *h, const R *p, int n, R *out) { for (int i = 0; i < n; i++) out[i] = field(h, p + 3 * i); }
void slopes(const Head *h, const R *p, int n, R *out) { const R e = .02; static const R K[4][3] = {{1, -1, -1}, {-1, -1, 1}, {-1, 1, -1}, {1, 1, 1}};
  for (int i = 0; i < n; i++) { R g[3] = {0, 0, 0}; for (int k = 0; k < 4; k++) { R q[3]; for (int c = 0; c < 3; c++) q[c] = p[3 * i + c] + e * K[k][c]; R v = field(h, q); for (int c = 0; c < 3; c++) g[c] += v * K[k][c]; } for (int c = 0; c < 3; c++) out[3 * i + c] = g[c] / (4 * e); } }
/** o: eye. d: n unit ways. t: result, or 1e9. */
long march(const Head *h, const R *o, const R *d, int n, R scale, R *t, int *steps) { long evals = 0; const R mid[3] = {-60, -40, 0};
  for (int i = 0; i < n; i++) { const R *w = d + 3 * i; R b = 0, c = -165. * 165.; for (int k = 0; k < 3; k++) { R m = mid[k] - o[k]; b += m * w[k]; c += m * m; } R q = b * b - c; t[i] = 1e9; steps[i] = 0; if (q <= 0) continue; q = sqrt(q); R s = b - q, end = b + q;
    for (int j = 0; j < 220 && s < end; j++) { R p[3] = {o[0] + s * w[0], o[1] + s * w[1], o[2] + s * w[2]}, v = field(h, p); evals++; steps[i]++; if (v < .01) { t[i] = s; break; } s += v * scale; } }
  return evals; }
