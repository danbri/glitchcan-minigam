// The analytic body on the CPU for clay pictures and checks. Uses the distances of ../sdf-head/field.c (Inigo Quilez, MIT) and the analytic head.
#include "../sdf-head/field.c"
enum { ELL, CONE, SWEEP, HILL, NTAB = 33, NARC = 21 };
typedef struct { R o[3], d[3], f[3], s[3], lo, hi, cap[2], row[NTAB][7]; } Line; // sweep: start, direction, forward, outward; rows as in skin-shapes.js
typedef struct { int type, cut, pair, group, rest; R k, high, highw; Prim q, w; Line a, b; } Part; // group: 0 trunk, 1.. limbs. q, a: right, w, b: left
typedef struct { int n, groups; const Part *part; R join[8], reach[8][2]; const Head *head; R origin[3], neck; int wear; R lo[16][3], hi[16][3], M[12], cuff[4][12], len[2], arc[16][NARC][16], hair; } Body; // origin: middle of the eyes in the body. lo, hi: box of each group, right then left (trunk: at rest). M: from the world to the rest pose, for the head and chest. cuff: the same for shin and forearm, right then left; hair: 1 draws plain clay hair, only for pictures
static inline R soft(R a, R b, R k) { return a > 1e8 ? b : b > 1e8 ? a : smin(a, b, k); }
static inline R boxOf(const Body *b, int g, const R *p) { R s = 0; for (int k = 0; k < 3; k++) { R d = fmax(fmax(b->lo[g][k] - p[k], p[k] - b->hi[g][k]), 0.); s += d * d; } return sqrt(s); }
/** Outline along a line: rounded ends, four quarter outlines that meet with one tangent. Radial distance, so a step must be shorter than it. */
static R sweepOf(const Line *l, const R *p) {
  R v[3] = {p[0] - l->o[0], p[1] - l->o[1], p[2] - l->o[2]}, t = v[0] * l->d[0] + v[1] * l->d[1] + v[2] * l->d[2], c = fmin(fmax(t, l->lo), l->hi), e = t - c, u = (c - l->lo) / (l->hi - l->lo) * (NTAB - 1); int i = u >= NTAB - 1 ? NTAB - 2 : (int)u; u -= i; R r[7];
  const R (*T)[7] = l->row; for (int k = 0; k < 7; k++) { R a = T[i][k], b = T[i + 1][k], z = i ? T[i - 1][k] : 2 * a - b, c = i < NTAB - 2 ? T[i + 2][k] : 2 * b - a, w = 1 - u; r[k] = (w * w * w * z + (3 * u * u * u - 6 * u * u + 4) * a + (3 * w * w * w - 6 * w * w + 4) * b + u * u * u * c) / 6; }
  R x = v[0] * l->f[0] + v[1] * l->f[1] + v[2] * l->f[2] - r[0], z = v[0] * l->s[0] + v[1] * l->s[1] + v[2] * l->s[2] - r[1], cap = l->cap[e > 0], a = fabs(x) / (x > 0 ? r[2] : r[3]), b = fabs(z) / (z > 0 ? r[5] : r[4]);
  R q = pow(pow(a, r[6]) + pow(b, r[6]) + 1e-12, 1 / r[6]); q = sqrt(q * q + e * e / (cap * cap)); return sqrt(x * x + z * z + e * e) * (1 - 1 / q); }
static inline R partOf(const Part *a, const R *p, int s) { return a->type == SWEEP ? sweepOf(s ? &a->b : &a->a, p) : shape(a->type, s ? &a->w : &a->q, p); }
/** Undo the bend of a joint or the spine: the place of p in the rest pose. Between two frames the planes give the height. Where p lies between planes more than once, the place nearest to the middle line wins. */
/** thick: how much deeper the upper bone's flesh gets than the lower one's, for each mm from the joint: a folded thigh and calf meet where both are equally deep. */
static void unbend(const R (*A)[16], const R *p, R *q, R thick) { R best = 1e18, a[3], c[3];
  // The middle line between two planes is a chord; an arc lies outside it by gap * turn * w (1 - w) / 2, away from the side that folds. Without this the kneecap has a stripe at each plane.
  R ends[2]; for (int e = 0; e < 2; e++) { const R *F = A[e ? NARC - 1 : 0]; ends[e] = F[4] * (p[0] - F[12]) + F[7] * (p[1] - F[13]) + F[10] * (p[2] - F[14]); } int near = !(ends[0] < -40 || ends[1] > 40); // far from the joint only the two bones count
  for (int i = 0; i < NARC; i++) { const R *F = A[i]; R d[3] = {p[0] - F[12], p[1] - F[13], p[2] - F[14]}, w = 0; for (int k = 0; k < 3; k++) c[k] = F[3 + k] * d[0] + F[6 + k] * d[1] + F[9 + k] * d[2]; c[0] /= F[15]; c[2] /= F[15];
#define TRY(X, Y, Z) { R x = X, z = Z, y = Y, over = fmax(fmax(A[0][1] - y, y - A[NARC - 1][1]), 0.), m = fmax(sqrt(x * x + z * z) - thick * fmax(y - A[NARC - 1][1], 0.), 0.), r = m * m + (thick > 0 ? 0 : over * over); if (r < best) { best = r; q[0] = F[0] + x; q[1] = y; q[2] = F[2] + z; } }
    if (!i && c[1] < 0) TRY(c[0], F[1] + c[1], c[2])
    if (near && i && a[1] >= 0 && c[1] < 0) { w = a[1] / (a[1] - c[1]); const R *E = A[i - 1]; R g = (a[1] - c[1]) * w * (1 - w) / 2 / F[15], t[3], m[2] = {0, 0}; for (int k = 0; k < 3; k++) t[k] = F[4 + 3 * k] - E[4 + 3 * k]; for (int k = 0; k < 3; k++) { m[0] += F[3 + 3 * k] * t[k]; m[1] += F[5 + 3 * k] * t[k]; }
      TRY(a[0] + w * (c[0] - a[0]) - g * m[0], E[1] + w * (F[1] - E[1]), a[2] + w * (c[2] - a[2]) - g * m[1]) }
    if (i == NARC - 1 && c[1] >= 0) TRY(c[0], F[1] + c[1], c[2])
    for (int k = 0; k < 3; k++) a[k] = c[k]; }
  if (best > 1e17) for (int k = 0; k < 3; k++) q[k] = p[k]; }
static inline void rest(const R *M, const R *p, R *q) { for (int k = 0; k < 3; k++) q[k] = M[4 * k] * p[0] + M[4 * k + 1] * p[1] + M[4 * k + 2] * p[2] + M[4 * k + 3]; }
/** Skin. who: 0 trunk, 1 head, 2.. limb group and side, 10 hair. */
static R bare(const Body *b, const R *p, int *who) {
  R g = 1e9, hill = 0, over = 0, u[3], h[3], hair = 1e9; int i = 0; unbend(b->arc[0], p, u, 0); R far = boxOf(b, 0, u); *who = 0;
  for (; i < b->n && !b->part[i].group; i++) { const Part *a = b->part + i; if (far > 60) { g = far; continue; } if (a->type == HILL) { R v = a->high * hillOf(&a->q, u) + (a->pair ? a->highw * hillOf(&a->w, u) : 0); if (a->rest) over += v; else hill += v; continue; } R d = partOf(a, u, 0); if (a->pair) d = smin(d, partOf(a, u, 1), a->k); g = soft(g, d, a->k); }
  if (far <= 60) g -= hill;
  if (b->head) { rest(b->M, p, h); for (int k = 0; k < 3; k++) h[k] -= b->origin[k]; R l = sqrt((h[0] + 60) * (h[0] + 60) + (h[1] + 40) * (h[1] + 40) + h[2] * h[2]), f = l < 260 ? field(b->head, h) : l - 200;
    if (b->hair) { R line = 47 + 4 * cos(h[2] / 24) + .57 * h[0] - .82 * h[1], back = smax(h[0] + 104, -78 - h[1], 20); hair = smax(f - 9 - .5 * sin(h[2] * .4 + h[0] * .1), smin(line, back, 30), 9); R c[3] = {h[0] + 178, h[1] - 6, h[2]}; { R e[3] = {(h[0] + 70) / 125, (h[1] - 8) / 122, h[2] / 85}, q = sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]); hair = smax(hair, 85 * (q - 1), 8); } hair = smin(hair, sqrt(c[0] * c[0] * 1.2 + c[1] * c[1] + c[2] * c[2]) - 34, 12); }
    { R e = fmax(-160 - .25 * (h[0] + 165) - h[1], 0.); f += .012 * e * e; } { R e = fmax(l - 190, 0.); f += .03 * e * e; } if (f < g) *who = 1; g = soft(g, f, b->neck); }
  R f = g, near[8], ease[8]; // the first leg, until the second one is known: they meet softly under the trunk
  for (int s = 0; s < 2; s++) for (int j = i; j < b->n;) { int k = b->part[j].group; R d = 1e9, out = boxOf(b, k + 8 * s, p), join = 1; hill = 0; if (out > 60) d = out; else unbend(b->arc[k + 8 * s], p, u, k == 1 ? .1 : 0);
    for (; j < b->n && b->part[j].group == k; j++) if (out <= 60) { const Part *a = b->part + j; const R *x = a->rest ? u : p; if (a->type == HILL) hill += (s ? a->highw : a->high) * hillOf(s ? &a->w : &a->q, x); else d = soft(d, partOf(a, x, s), a->k); }
    if (out <= 60) { d -= hill; join = fmin(fmax((u[1] - b->reach[k][0]) / (b->reach[k][1] - b->reach[k][0]), 0.), 1.); join = join * join * (3 - 2 * join); } if (k == 1) { if (!s) { near[k] = d; ease[k] = join; } else if (out <= 60 || near[k] < 1e3) { R w = fmin(fmax(.5 + (d - near[k]) / 40, 0.), 1.), e = out <= 60 ? fmin(join, ease[k]) : 0; d = smin(near[k], d, .5 + 13.5 * e); join += (ease[k] - join) * w; } } R y = smin(g, d, 2 + (b->join[k] - 2) * join); if (y < f - .01) *who = k * 2 + s; f = fmin(f, y); }
  f -= over; if (hair < f) { *who = 10; return hair; } return f; }
/** what: 0 skin, 1 suit (from the neck to wrists and ankles), 3 hair. The suit has no thickness: it is a colour. */
R dressed(const Body *b, const R *p, int *what) { int who; R f = bare(b, p, &who), u[3]; if (who == 10) { *what = 3; return f; } *what = 0; if (!b->wear) return f; *what = 1; rest(b->M, p, u);
  if (who < 2) { if (u[1] > 1462 - .32 * u[0]) *what = 0; } else { int limb = who / 2 - 1, s = who & 1; if (limb < 2) { rest(b->cuff[limb * 2 + s], p, u); if (limb ? u[1] < b->len[1] : u[1] < b->len[0]) *what = 0; } } return f; }
long look(const Body *b, const R *o, const R *d, int n, const R *lo, const R *hi, R *t, R *N, int *what) { long evals = 0;
  for (int i = 0; i < n; i++) { const R *w = d + 3 * i; R a = 0, e = 1e9; t[i] = 1e9; for (int k = 0; k < 3; k++) { R u = (lo[k] - o[k]) / w[k], v = (hi[k] - o[k]) / w[k]; a = fmax(a, fmin(u, v)); e = fmin(e, fmax(u, v)); } int m;
    for (int j = 0; j < 700 && a < e; j++) { R p[3] = {o[0] + a * w[0], o[1] + a * w[1], o[2] + a * w[2]}, v = dressed(b, p, &m); evals++; if (v < .05) { t[i] = a; what[i] = m; static const R K[4][3] = {{1, -1, -1}, {-1, -1, 1}, {-1, 1, -1}, {1, 1, 1}}; R g[3] = {0, 0, 0}; for (int k = 0; k < 4; k++) { R q[3]; for (int c = 0; c < 3; c++) q[c] = p[c] + .4 * K[k][c]; R u = dressed(b, q, &m); for (int c = 0; c < 3; c++) g[c] += u * K[k][c]; } R l = sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]) + 1e-12; for (int c = 0; c < 3; c++) N[3 * i + c] = g[c] / l; break; } a += v * .75; } }
  return evals; }
void values(const Body *b, const R *p, int n, R *out, int *what) { for (int i = 0; i < n; i++) out[i] = dressed(b, p + 3 * i, what + i); }
