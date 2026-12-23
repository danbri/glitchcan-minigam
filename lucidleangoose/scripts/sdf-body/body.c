// The analytic body on the CPU for clay pictures and checks. Uses the distances of ../sdf-head/field.c (Inigo Quilez, MIT) and the analytic head.
#include "../sdf-head/field.c"
typedef struct { int type, cut, pair, group; R k; Prim q, w; } Part; // group: 0 trunk, 1.. limbs. q: right, w: left
typedef struct { int n, groups; const Part *part; R join[8]; const Head *head; R origin[3], neck; int wear; R lo[16][3], hi[16][3], M[12], leg[2][12]; } Body; // origin: middle of the eyes in the body. lo, hi: box of each group, right then left. M: from the world to the rest pose, for the head and chest; leg: for the thighs
static inline R soft(R a, R b, R k) { return a > 1e8 ? b : b > 1e8 ? a : smin(a, b, k); }
/** Distance to the box of a group: a safe value far from it. */
static inline R boxOf(const Body *b, int g, const R *p) { R s = 0; for (int k = 0; k < 3; k++) { R d = fmax(fmax(b->lo[g][k] - p[k], p[k] - b->hi[g][k]), 0.); s += d * d; } return sqrt(s); }
static R partOf(const Part *a, const R *p) { R d = shape(a->type, &a->q, p); if (a->pair) d = smin(d, shape(a->type, &a->w, p), a->k); return d; }
/** Skin: bare trunk in *t, without clothes. Limbs have a mirror image. */
static R bare(const Body *b, const R *p, R *t, R *hips) { // *hips: trunk with the first limb (the legs)
  R g = 1e9, far = boxOf(b, 0, p); int i = 0; for (; i < b->n && !b->part[i].group; i++) { if (far > 60) { g = far; continue; } R d = partOf(b->part + i, p); g = b->part[i].cut ? smax(g, -d, b->part[i].k) : soft(g, d, b->part[i].k); }
  if (b->head) { R q[3]; for (int k = 0; k < 3; k++) q[k] = b->M[4 * k] * p[0] + b->M[4 * k + 1] * p[1] + b->M[4 * k + 2] * p[2] + b->M[4 * k + 3] - b->origin[k]; R l = sqrt((q[0] + 60) * (q[0] + 60) + (q[1] + 40) * (q[1] + 40) + q[2] * q[2]); g = soft(g, l < 260 ? smax(field(b->head, q), -232 - q[1], 8) : l - 200, b->neck); }
  *t = g; *hips = g; R f = g;
  for (int s = 0; s < 2; s++) { for (int j = i; j < b->n;) { int k = b->part[j].group; R d = 1e9, out = boxOf(b, k + 8 * s, p); if (out > 60) d = out; for (; j < b->n && b->part[j].group == k; j++) if (out <= 60) d = soft(d, shape(b->part[j].type, s ? &b->part[j].w : &b->part[j].q, p), b->part[j].k); d = smin(g, d, b->join[k]); f = smin(f, d, 2.); if (k == 1) *hips = smin(*hips, d, 2.); } }
  return f; }
/** With plain underwear. *what: 0 skin, 1 underwear. */
R dressed(const Body *b, const R *p, int *what) {
  R t, hips, f = bare(b, p, &t, &hips), u[3]; for (int k = 0; k < 3; k++) u[k] = b->M[4 * k] * p[0] + b->M[4 * k + 1] * p[1] + b->M[4 * k + 2] * p[2] + b->M[4 * k + 3]; R z = fabs(p[2]), v = fabs(u[2]), g[3]; { const R *L = b->leg[p[2] < 0]; for (int k = 0; k < 3; k++) g[k] = L[4 * k] * p[0] + L[4 * k + 1] * p[1] + L[4 * k + 2] * p[2] + L[4 * k + 3]; } *what = 0; if (!b->wear) return f;
  R low = smax(p[1] - (988 + .05 * p[0]), (858 - g[1]) * .86 + (z - 14) * .50, 6);                                       // briefs: below the waist line, above a line from the crotch to the hip that goes with the thigh
  R top = smax(smax(u[1] - 1398, 1168 - u[1], 6), smax((v - 118) * .97 + (u[1] - 1262) * .22, u[1] < 1300 ? -1e3 : 66 - sqrt(v * v + (u[1] - 1384) * (u[1] - 1384)), 6), 6); // top: a band with straps and a round neck, in the frame of the chest
  R c = fmin(smax(hips - 3.5, low, 3), smax(t - 4., top, 3)); if (c < f) { *what = 1; return c; } return f; }
long look(const Body *b, const R *o, const R *d, int n, const R *lo, const R *hi, R *t, R *N, int *what) { long evals = 0;
  for (int i = 0; i < n; i++) { const R *w = d + 3 * i; R a = 0, e = 1e9; t[i] = 1e9; for (int k = 0; k < 3; k++) { R u = (lo[k] - o[k]) / w[k], v = (hi[k] - o[k]) / w[k]; a = fmax(a, fmin(u, v)); e = fmin(e, fmax(u, v)); } int m;
    for (int j = 0; j < 260 && a < e; j++) { R p[3] = {o[0] + a * w[0], o[1] + a * w[1], o[2] + a * w[2]}, v = dressed(b, p, &m); evals++; if (v < .03) { t[i] = a; what[i] = m; static const R K[4][3] = {{1, -1, -1}, {-1, -1, 1}, {-1, 1, -1}, {1, 1, 1}}; R g[3] = {0, 0, 0}; for (int k = 0; k < 4; k++) { R q[3]; for (int c = 0; c < 3; c++) q[c] = p[c] + .15 * K[k][c]; R u = dressed(b, q, &m); for (int c = 0; c < 3; c++) g[c] += u * K[k][c]; } R l = sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]) + 1e-12; for (int c = 0; c < 3; c++) N[3 * i + c] = g[c] / l; break; } a += v * .8; } }
  return evals; }
void values(const Body *b, const R *p, int n, R *out, int *what) { for (int i = 0; i < n; i++) out[i] = dressed(b, p + 3 * i, what + i); }
