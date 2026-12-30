// ../../natural-20261222/diff/scripts/tract.c with free losses: la and lb (loss of a section = lam (la[f] + lb[f] / radius)) and the wall Yw (for each cm^2) are arrays
// of NB numbers that have gradients too. la, lb, Yw are the same for all frames; their gradients come out for each frame.
//   gcc -O3 -march=native -mprefer-vector-width=512 -ffast-math -fopenmp -shared -fPIC tract.c -o tract.so -lm
// Complex fields are float pairs of arrays [T][2][NB] (real part, imaginary part).
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define NB 257
#define MAXN 64
typedef float V[NB] __attribute__((aligned(64)));
typedef struct { V r, i; } Z;
#define FOR for (int f = 0; f < NB; f++)
#define CR(a, b) ((a).r[f] * (b).r[f] - (a).i[f] * (b).i[f])   // a b
#define CI(a, b) ((a).r[f] * (b).i[f] + (a).i[f] * (b).r[f])
#define JR(a, b) ((a).r[f] * (b).r[f] + (a).i[f] * (b).i[f])   // conj(a) b
#define JI(a, b) ((a).r[f] * (b).i[f] - (a).i[f] * (b).r[f])

typedef struct {
  int n, n0, side, lat, vel; const int *wall; // wall[i] 1 = wall port at junction i
  float minR, wallK, wallMin; const float *th; const float *la, *lb, *Yw; // Yw [2][NB]
} Cfg;
typedef struct { Z c[MAXN], h[MAXN], Xp[MAXN], Xu[MAXN], Sp[MAXN], Su[MAXN], Fp[MAXN], Fu[MAXN], Y[MAXN]; float s[MAXN][NB]; } Tape;

static void put(float *d, const Z *z) { memcpy(d, z->r, 4 * NB); memcpy(d + NB, z->i, 4 * NB); }
static void get(Z *z, const float *d) { memcpy(z->r, d, 4 * NB); memcpy(z->i, d + NB, 4 * NB); }

static float wallA(const Cfg *g, const float *A, int i) { return g->wallK * 2 * sqrtf(M_PI * fmaxf(g->wallMin, .5f * (A[i - 1] + A[i]))); }

static void forward(const Cfg *g, Tape *t, const float *A, float lam, const float *w, const float *fld[6], float *out[4], int noise) {
  const int n = g->n;
  V co, si; FOR { co[f] = cosf(lam * g->th[f]); si[f] = sinf(lam * g->th[f]); }
  Z PL, UL, Yg, Ys, Yl, Yn; get(&PL, fld[0]); get(&UL, fld[1]); get(&Yg, fld[2]); get(&Ys, fld[3]); get(&Yl, fld[4]); get(&Yn, fld[5]);
  const float *ywr = g->Yw, *ywi = g->Yw + NB;
  for (int i = 0; i < n; i++) {
    float ir = 1 / fmaxf(g->minR, sqrtf(A[i] / M_PI));
    FOR { float x = lam * (g->la[f] + g->lb[f] * ir), x2 = x * x, p = 1 + x2 * (.5f + x2 / 24), q = x * (1 + x2 * (1.f / 6 + x2 / 120)); t->c[i].r[f] = p * co[f]; t->c[i].i[f] = q * si[f]; t->h[i].r[f] = q * co[f]; t->h[i].i[f] = p * si[f]; }
    Z *Y = &t->Y[i]; memset(Y, 0, sizeof(Z));
    if (g->wall[i]) { float a = wallA(g, A, i); FOR { Y->r[f] += a * ywr[f]; Y->i[f] += a * ywi[f]; } }
    if (i == g->side) FOR { Y->r[f] += Ys.r[f]; Y->i[f] += Ys.i[f]; }
    if (i == g->lat) FOR { Y->r[f] += Yl.r[f]; Y->i[f] += Yl.i[f]; }
    if (i == g->vel) FOR { Y->r[f] += Yn.r[f]; Y->i[f] += Yn.i[f]; }
  }
  t->Xp[n - 1] = PL; t->Xu[n - 1] = UL;
  Z P0, U0;
  for (int i = n - 1; i >= 0; i--) {
    Z *c = &t->c[i], *h = &t->h[i], *P = &t->Xp[i], *U = &t->Xu[i], *Q = &t->Sp[i], *W = &t->Su[i], *Y = &t->Y[i];
    Z *np = i ? &t->Xp[i - 1] : &P0, *nu = i ? &t->Xu[i - 1] : &U0;
    float a = A[i], ia = 1 / a;
    FOR {
      Q->r[f] = CR(*c, *P) + ia * CR(*h, *U); Q->i[f] = CI(*c, *P) + ia * CI(*h, *U);
      W->r[f] = a * CR(*h, *P) + CR(*c, *U); W->i[f] = a * CI(*h, *P) + CI(*c, *U);
      np->r[f] = Q->r[f]; np->i[f] = Q->i[f];
      nu->r[f] = W->r[f] + CR(*Y, *Q); nu->i[f] = W->i[f] + CI(*Y, *Q);
    }
  }
  if (out) { put(out[0], &P0); put(out[1], &U0); put(out[2], &t->Sp[g->vel]); }
  Z N; memset(&N, 0, sizeof N);
  if (noise) {
    Z P, U; FOR { P.r[f] = 1; P.i[f] = 0; U.r[f] = -Yg.r[f]; U.i[f] = -Yg.i[f]; }
    for (int i = 0; i < n; i++) {
      Z *c = &t->c[i], *h = &t->h[i], *Y = &t->Y[i];
      FOR { float ur = U.r[f] - CR(*Y, P), ui = U.i[f] - CI(*Y, P); U.r[f] = ur; U.i[f] = ui; }
      t->Fp[i] = P; t->Fu[i] = U;
      if (i >= g->n0) {
        Z *Pb = &t->Sp[i], *Ub = &t->Su[i]; float ww = w[i - g->n0];
        FOR {
          float dr = CR(U, *Pb) - CR(*Ub, P), di = CI(U, *Pb) - CI(*Ub, P), m = 1 / (fabsf(dr) + fabsf(di) + 1e-10f), q; dr *= m; di *= m; q = ww * m / (dr * dr + di * di + 1e-20f);
          N.r[f] += q * (U.r[f] * dr + U.i[f] * di); N.i[f] += q * (U.i[f] * dr - U.r[f] * di);
        }
      }
      if (i == n - 1) break;
      float a = A[i], ia = 1 / a;
      FOR {
        float pr = CR(*c, P) - ia * CR(*h, U), pi = CI(*c, P) - ia * CI(*h, U);
        float ur = CR(*c, U) - a * CR(*h, P), ui = CI(*c, U) - a * CI(*h, P);
        float s = 1 / (fabsf(pr) + fabsf(pi) + 1e-6f); t->s[i][f] = s;
        P.r[f] = pr * s; P.i[f] = pi * s; U.r[f] = ur * s; U.i[f] = ui * s;
      }
    }
  }
  if (out) put(out[3], &N);
}

void tract_fwd(const Cfg *g, int T, const float *A, const float *lam, const float *w, const float **fld, float **out, int noise, int nt) {
#pragma omp parallel num_threads(nt)
  {
    Tape *t = aligned_alloc(64, (sizeof(Tape) + 63) / 64 * 64);
#pragma omp for schedule(static)
    for (int k = 0; k < T; k++) {
      const float *fk[6]; float *ok[4];
      for (int j = 0; j < 6; j++) fk[j] = fld[j] + (size_t)k * 2 * NB;
      for (int j = 0; j < 4; j++) ok[j] = out[j] + (size_t)k * 2 * NB;
      forward(g, t, A + k * g->n, lam[k], w + k * (g->n - g->n0), fk, ok, noise);
    }
    free(t);
  }
}

static void adjoint(const Cfg *g, Tape *t, const float *A, float lam, const float *w, const float *fld[6], const float *ct[4],
                    float *gA, float *glam, float *gw, float *gf[6], float *gla, float *glb, float *gY, int noise) {
  const int n = g->n;
  Z Pbb[MAXN - 16], Ubb[MAXN - 16]; memset(Pbb, 0, sizeof Pbb); memset(Ubb, 0, sizeof Ubb);
  double ab[MAXN] = {0}, awb[MAXN] = {0}, phi = 0;
  static _Thread_local float xb[MAXN][NB]; memset(xb, 0, sizeof xb); // for each section and frequency: gradient of its loss
  memset(gla, 0, 4 * NB); memset(glb, 0, 4 * NB); memset(gY, 0, 8 * NB);
  Z yb[4]; memset(yb, 0, sizeof yb); // glottis, side, lat, nose
  const float *ywr = g->Yw, *ywi = g->Yw + NB;
  Z Pc, Uc, Nc; memset(&Pc, 0, sizeof Pc); memset(&Uc, 0, sizeof Uc); get(&Nc, ct[3]);
#define YADJ(yr, yi) { if (g->wall[i]) { aw += (yr) * ywr[f] + (yi) * ywi[f]; gY[f] += wa * (yr); gY[NB + f] += wa * (yi); } YBr[f] += yr; YBi[f] += yi; }
  if (noise) for (int i = n - 1; i >= 0; i--) {
    Z *c = &t->c[i], *h = &t->h[i], *P = &t->Fp[i], *U = &t->Fu[i], *Y = &t->Y[i];
    float a = A[i], ia = 1 / a, p_ = 0, a_ = 0, aw = 0, w_ = 0, wa = g->wall[i] ? wallA(g, A, i) : 0, *x_ = xb[i];
    Z Pn, Un; memset(&Pn, 0, sizeof Pn); memset(&Un, 0, sizeof Un);
    if (i < n - 1) {
      Z q, v; FOR { float s = t->s[i][f]; q.r[f] = s * Pc.r[f]; q.i[f] = s * Pc.i[f]; v.r[f] = s * Uc.r[f]; v.i[f] = s * Uc.i[f]; }
      for (int f = 0; f < NB; f++) {
        Pn.r[f] = JR(*c, q) - a * JR(*h, v); Pn.i[f] = JI(*c, q) - a * JI(*h, v);
        Un.r[f] = JR(*c, v) - ia * JR(*h, q); Un.i[f] = JI(*c, v) - ia * JI(*h, q);
        float hUr = CR(*h, *U), hUi = CI(*h, *U), hPr = CR(*h, *P), hPi = CI(*h, *P);
        float d1r = hPr - ia * CR(*c, *U), d1i = hPi - ia * CI(*c, *U), d2r = hUr - a * CR(*c, *P), d2i = hUi - a * CI(*c, *P);
        x_[f] += d1r * q.r[f] + d1i * q.i[f] + d2r * v.r[f] + d2i * v.i[f];
        p_ += g->th[f] * (d1r * q.i[f] - d1i * q.r[f] + d2r * v.i[f] - d2i * v.r[f]);
        a_ += ia * ia * (hUr * q.r[f] + hUi * q.i[f]) - (hPr * v.r[f] + hPi * v.i[f]);
      }
    }
    if (i >= g->n0) {
      Z *Pb = &t->Sp[i], *Ub = &t->Su[i], *pb = &Pbb[i - g->n0], *ub = &Ubb[i - g->n0]; float ww = w[i - g->n0];
      for (int f = 0; f < NB; f++) {
        float dr = CR(*U, *Pb) - CR(*Ub, *P), di = CI(*U, *Pb) - CI(*Ub, *P), m_ = 1 / (fabsf(dr) + fabsf(di) + 1e-10f), q; dr *= m_; di *= m_; q = m_ / (dr * dr + di * di + 1e-20f);
        float er = dr * q, ei = -di * q; // 1 / D
        float mr = U->r[f] * er - U->i[f] * ei, mi = U->r[f] * ei + U->i[f] * er; // U1 / D
        w_ += mr * Nc.r[f] + mi * Nc.i[f];
        float br = ww * Nc.r[f], bi = ww * Nc.i[f];
        float e1r = er * br + ei * bi, e1i = er * bi - ei * br;
        Z G; G.r[f] = -(mr * e1r + mi * e1i); G.i[f] = -(mr * e1i - mi * e1r); // conj(n) conj(1/D) nbar
        Un.r[f] += e1r + JR(*Pb, G); Un.i[f] += e1i + JI(*Pb, G);
        Pn.r[f] -= JR(*Ub, G); Pn.i[f] -= JI(*Ub, G);
        pb->r[f] += JR(*U, G); pb->i[f] += JI(*U, G);
        ub->r[f] -= JR(*P, G); ub->i[f] -= JI(*P, G);
      }
      gw[i - g->n0] = w_;
    }
    int any = g->wall[i] || i == g->side || i == g->lat || i == g->vel;
    if (any) {
      Z d; float *YBr = d.r, *YBi = d.i; memset(&d, 0, sizeof d);
      for (int f = 0; f < NB; f++) {
        Pn.r[f] -= JR(*Y, Un); Pn.i[f] -= JI(*Y, Un);
        float yr = -JR(*P, Un), yi = -JI(*P, Un); YADJ(yr, yi)
      }
      int j = i == g->side ? 1 : i == g->lat ? 2 : i == g->vel ? 3 : 0;
      if (j) FOR { yb[j].r[f] += d.r[f]; yb[j].i[f] += d.i[f]; }
    }
    Pc = Pn; Uc = Un; phi += p_; ab[i] += a_; awb[i] += aw;
  }
  if (noise) FOR { yb[0].r[f] -= Uc.r[f]; yb[0].i[f] -= Uc.i[f]; }
  get(&Pc, ct[0]); get(&Uc, ct[1]);
  Z Pvc; get(&Pvc, ct[2]);
  for (int i = 0; i < n; i++) {
    Z *c = &t->c[i], *h = &t->h[i], *P = &t->Xp[i], *U = &t->Xu[i], *Q = &t->Sp[i], *Y = &t->Y[i];
    float a = A[i], ia = 1 / a, p_ = 0, a_ = 0, aw = 0, wa = g->wall[i] ? wallA(g, A, i) : 0, *x_ = xb[i];
    int any = g->wall[i] || i == g->side || i == g->lat || i == g->vel;
    if (any) {
      Z d; float *YBr = d.r, *YBi = d.i; memset(&d, 0, sizeof d);
      for (int f = 0; f < NB; f++) {
        float yr = JR(*Q, Uc), yi = JI(*Q, Uc); YADJ(yr, yi)
        Pc.r[f] += JR(*Y, Uc); Pc.i[f] += JI(*Y, Uc);
      }
      int j = i == g->side ? 1 : i == g->lat ? 2 : i == g->vel ? 3 : 0;
      if (j) FOR { yb[j].r[f] += d.r[f]; yb[j].i[f] += d.i[f]; }
    }
    if (i == g->vel) FOR { Pc.r[f] += Pvc.r[f]; Pc.i[f] += Pvc.i[f]; }
    if (noise && i >= g->n0) { Z *pb = &Pbb[i - g->n0], *ub = &Ubb[i - g->n0]; FOR { Pc.r[f] += pb->r[f]; Pc.i[f] += pb->i[f]; Uc.r[f] += ub->r[f]; Uc.i[f] += ub->i[f]; } }
    Z Pn, Un;
    for (int f = 0; f < NB; f++) {
      Pn.r[f] = JR(*c, Pc) + a * JR(*h, Uc); Pn.i[f] = JI(*c, Pc) + a * JI(*h, Uc);
      Un.r[f] = JR(*c, Uc) + ia * JR(*h, Pc); Un.i[f] = JI(*c, Uc) + ia * JI(*h, Pc);
      float hUr = CR(*h, *U), hUi = CI(*h, *U), hPr = CR(*h, *P), hPi = CI(*h, *P);
      float d1r = hPr + ia * CR(*c, *U), d1i = hPi + ia * CI(*c, *U), d2r = hUr + a * CR(*c, *P), d2i = hUi + a * CI(*c, *P);
      x_[f] += d1r * Pc.r[f] + d1i * Pc.i[f] + d2r * Uc.r[f] + d2i * Uc.i[f];
      p_ += g->th[f] * (d1r * Pc.i[f] - d1i * Pc.r[f] + d2r * Uc.i[f] - d2i * Uc.r[f]);
      a_ += hPr * Uc.r[f] + hPi * Uc.i[f] - ia * ia * (hUr * Pc.r[f] + hUi * Pc.i[f]);
    }
    Pc = Pn; Uc = Un; phi += p_; ab[i] += a_; awb[i] += aw;
  }
  put(gf[0], &Pc); put(gf[1], &Uc); for (int j = 0; j < 4; j++) put(gf[2 + j], &yb[j]);
  double gl = phi; memset(gA, 0, 4 * n);
  for (int i = 0; i < n; i++) {
    float r0 = sqrtf(A[i] / M_PI), r = fmaxf(g->minR, r0), ir = 1 / r, *x_ = xb[i], s = 0, u = 0;
    FOR { s += x_[f] * (g->la[f] + g->lb[f] * ir); u += x_[f] * g->lb[f]; gla[f] += lam * x_[f]; glb[f] += lam * ir * x_[f]; }
    gl += s;
    gA[i] += ab[i] + (r0 > g->minR ? u * lam * -1 / (2 * A[i] * r) : 0);
    if (g->wall[i]) { float m = .5f * (A[i - 1] + A[i]); if (m > g->wallMin) { float d = awb[i] * g->wallK * sqrtf(M_PI / m) * .5f; gA[i - 1] += d; gA[i] += d; } }
  }
  *glam = gl;
}

void tract_vjp(const Cfg *g, int T, const float *A, const float *lam, const float *w, const float **fld, const float **ct,
               float *gA, float *glam, float *gw, float **gf, float *gla, float *glb, float *gY, int noise, int nt) {
#pragma omp parallel num_threads(nt)
  {
    Tape *t = aligned_alloc(64, (sizeof(Tape) + 63) / 64 * 64);
#pragma omp for schedule(static)
    for (int k = 0; k < T; k++) {
      const float *fk[6], *ck[4]; float *gk[6]; int nn = g->n - g->n0;
      for (int j = 0; j < 6; j++) { fk[j] = fld[j] + (size_t)k * 2 * NB; gk[j] = gf[j] + (size_t)k * 2 * NB; }
      for (int j = 0; j < 4; j++) ck[j] = ct[j] + (size_t)k * 2 * NB;
      forward(g, t, A + k * g->n, lam[k], w + k * nn, fk, 0, noise);
      memset(gw + k * nn, 0, 4 * nn);
      adjoint(g, t, A + k * g->n, lam[k], w + k * nn, fk, ck, gA + k * g->n, glam + k, gw + k * nn, gk, gla + (size_t)k * NB, glb + (size_t)k * NB, gY + (size_t)k * 2 * NB, noise);
    }
    free(t);
  }
}
