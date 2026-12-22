"""Paint the skin of the twelve persons. See docs/people-body/skin.md.
Run from lucidleangoose: python3 scripts/build-skin.py <folder of the ICT-FaceKit FaceXModel> [names or: zones points]
All marks are drawn by rules with a fixed seed for each person. No photo is used.
Output in docs/studies/faces: <person>-skin.jpg (front of the head: R melanin, G blood, B height), zones.jpg (R oil, G pores, B flush), skin.bin (thickness and softness of each point).
"""
import importlib.util, sys, zlib
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
from scipy.ndimage import gaussian_filter, distance_transform_edt
s = importlib.util.spec_from_file_location('face', Path(__file__).parent/'build-face.py'); face = importlib.util.module_from_spec(s); s.loader.exec_module(face)
OUT, step, H = face.OUT, face.step, 1024
# How many of each mark. All are choices, by age and complexion. m: moles, f: freckles, p: raised brown papules, spot: age spots, acne: inflamed now, mark: left by acne, pit: scars, vein: broken veins,
# bump: razor bumps, patch: brown patches (melasma), red: redness of cheek and nose, lump: size of small lumps, blot: uneven colour
WHO = dict(Ana=dict(m=12, f=160, mark=26, acne=4, pit=26, vein=1, red=.3, lump=1, blot=1.4), Anya=dict(m=7, f=1500, mark=10, acne=6, pit=5, vein=6, red=.6, lump=.8, blot=1.3), Nell=dict(m=10, p=16, mark=44, acne=5, pit=22, red=.15, lump=1, blot=1.7),
           Jules=dict(m=8, f=60, spot=8, mark=14, acne=2, patch=9, pit=10, vein=12, red=.4, lump=1.2, blot=1.5), Ruth=dict(m=8, p=34, spot=8, mark=10, pit=6, red=.2, lump=1.2, blot=1.3), Alma=dict(m=7, p=22, spot=26, mark=4, pit=4, red=.15, lump=1.4, blot=1.5),
           Eli=dict(m=5, f=30, acne=36, mark=95, pit=60, red=.5, lump=1.2, blot=1.4), Leon=dict(m=8, f=70, acne=9, mark=45, pit=130, vein=4, red=.45, lump=1.3, blot=1.4), Omar=dict(m=5, mark=44, acne=5, pit=45, bump=80, spot=2, red=.15, lump=1.2, blot=1.3),
           Robin=dict(m=7, f=60, spot=12, vein=60, acne=12, mark=26, pit=80, red=1, lump=1.7, blot=1.2), Ian=dict(m=9, f=260, spot=34, vein=30, mark=3, pit=6, red=.6, lump=1.2, blot=1.5), Finn=dict(m=11, f=120, spot=46, vein=46, mark=3, pit=8, red=.8, lump=1.5, blot=1.5))

def plan(z):
    """Place on the neutral head (cm) of each picture point of the front half."""
    x, F, FT = z['neutral'], z['F'], z['FT']; m = (F[:, 0] < 9409) & (F.max(1) < 9409) & (z['vt'][np.maximum(FT[:, :3], 0), 0].max(1) <= 1.0001); ids, t = F[m].ravel(), FT[m].ravel(); ok = ids >= 0; t, k = np.unique(t[ok], return_index=True); ids = ids[ok][k]; uv = z['vt'][t]
    V, U = np.mgrid[0:H, 0:H]; q = np.c_[(U.ravel()+.5)/H, 1-(V.ravel()+.5)/H]; P = LinearNDInterpolator(uv, x[ids])(q); bad = np.isnan(P[:, 0]); P[bad] = NearestNDInterpolator(uv, x[ids])(q[bad]); return P.reshape(H, H, 3).astype('f4')

def noise(s, r): a = gaussian_filter(r.normal(size=(H, H)).astype('f4'), s, mode='wrap'); return a/a.std()

def paint(name, P, w):
    r = np.random.default_rng(zlib.crc32(('skin '+name).encode())); X, Y, Z = P[..., 0], P[..., 1], P[..., 2]; a = abs(X); side = np.where(X > 0, 1, -1); front = step(3, 7, Z); G = lambda cx, cy, ax, ay: np.exp(-((a-cx)/ax)**2-((Y-cy)/ay)**2)
    U = np.broadcast_to((np.arange(H)+.5)/H, (H, H)); edge = step(.0, .05, np.minimum(U, 1-U))
    lipT = np.interp(a, [0, .35, .75, 1.3, 2.0, 2.5], [-2.62, -2.52, -2.42, -2.62, -3.12, -3.5]); lipL = np.interp(a, [0, .6, 1.2, 1.8, 2.3, 2.5], [-4.42, -4.40, -4.25, -3.98, -3.68, -3.52]); lips = (a < 2.7) & (Y < lipT+.06) & (Y > lipL-.06) & (Z > 8.3)
    eye = np.hypot((a-3.1)/1.75, (Y-3.55)/.95) < 1; hole = (Z > 9.5) & (a < 1.35) & (Y < .1) & (Y > -1.3) & (np.gradient(Z, axis=0) < -.12); free = ~lips & ~eye & (Z > 1.5) & (Y > -13)
    M = np.zeros((H, H), 'f4'); B = np.zeros((H, H), 'f4'); D = np.zeros((H, H), 'f4') # melanin, blood (logarithmic), height in mm
    uneven = 1+.35*noise(120, r) # one side has more than the other
    M += w.get('blot', 1)*.4*(.055*noise(34, r)+.030*noise(11, r)+.016*noise(3.2, r)+.02*noise(1.1, r)); B += w.get('blot', 1)*.75*(.085*noise(30, r)+.06*noise(10, r)+.035*noise(3.6, r))
    M += -.05*G(3.6, .4, 1.8, 1.4)*front+.06*G(0, 8.6, 5, 2.4)*front+.05*G(3.0, 2.2, 1.5, .6)*front+.045*G(3.2, 4.7, 1.8, .6)*front-.05*step(-6.5, -9, Y)+.05*G(0, -5.6, 2.4, 1)*front
    red = w.get('red', .3); shape = G(4.0, -.5, 1.7, 1.5)*front*(1+.3*noise(9, r))+.9*G(0, -.1, 1.35, 1.0)*step(10, 11.6, Z)+.35*G(0, -6.3, 1.4, .9)*front+.55*G(1.75, -.9, .45, .8)*front; B += (.12+.62*red)*np.clip(shape, 0, 1.4)*uneven
    B += .10*G(3.0, 2.4, 1.6, .7)*front+.10*G(3.0, 4.6, 1.6, .5)*front
    D += w.get('lump', 1)*(.075*noise(15, r)+.032*noise(7.5, r)+.008*noise(3.2, r))*np.where(lips | eye, .15, 1)+.035*np.clip(noise(3.4, r), -1, 2)*G(0, -6.0, 1.5, 1)*front*w.get('lump', 1)
    def at(weight, n, gap=0):
        p = (weight*free).ravel().astype('f8'); p /= p.sum(); out = []
        for k in r.choice(H*H, size=n*(6 if gap else 1), p=p):
            c = P.reshape(-1, 3)[k]
            if gap and any(np.linalg.norm(c-o[2]) < gap for o in out): continue
            out.append((k//H, k % H, c))
            if len(out) == n: break
        return out
    def near(i, j, c, rad): # window round a place and the distance in cm, squeezed and turned at random
        n = int(rad/.024)+3; s = np.s_[max(0, i-n):i+n+1, max(0, j-n):j+n+1]; e = P[s]-c; return s, np.linalg.norm(e, axis=2), e
    def ragged(e, d, rad, much): t = r.uniform(0, 6.28); f = np.arctan2(e[..., 1], e[..., 0]); return d*(1+much*(np.sin(2*f+t)*.5+np.sin(3*f+2*t)*.35+np.sin(5*f+t*3)*.2))
    all_ = front+.12
    for i, j, c in at((G(2.2, .8, 3.0, 1.7)+.5*G(0, 1.5, 1.2, 2)+.35*G(0, 7.4, 5, 2)+.10)*step(1, 5, Z)*np.clip(uneven, .3, 2)*(1+.8*np.clip(noise(16, r), -1, 2)), w.get('f', 0)): # freckles
        rad = .022*np.exp(r.normal(0, .42)); s, d, e = near(i, j, c, 2.6*rad); M[s] = np.maximum(M[s], M[s]*.5+r.uniform(.10, .42)*(1-step(.6*rad, 1.7*rad, ragged(e, d, rad, .35))))
    for i, j, c in at((G(4.6, 1.2, 2.4, 2.8)+G(3.5, 7.2, 3, 2)+.3*G(5.5, -4, 2, 2.5))*all_, w.get('spot', 0), .25): # age spots: flat, sharp and ragged
        rad = .11*np.exp(r.normal(0, .5)); s, d, e = near(i, j, c, 2.2*rad); q = ragged(e, d, rad, .30); M[s] += r.uniform(.12, .30)*(1-step(.72*rad, 1.12*rad, q))*(.85+.15*np.sin(e[..., 0]*90+e[..., 1]*70)); D[s] += .015*(1-step(.7*rad, 1.1*rad, q))
    for i, j, c in at((G(4.2, .6, 1.8, 1.1)+.8*G(1.2, -2, 1.6, .5)+.9*G(1.8, 7, 2.6, 1.4))*all_, w.get('patch', 0)): # melasma
        rad = r.uniform(.5, 1.1); s, d, e = near(i, j, c, 1.8*rad); M[s] += .10*(1-step(.3*rad, 1.5*rad, ragged(e, d, rad, .5)))
    for i, j, c in at((all_+.6*step(-7, -9, Y))*(1-.6*G(0, 0, 1.5, 1.5)), w.get('m', 0), .8): # moles
        rad = .075*np.exp(r.normal(0, .42)); s, d, e = near(i, j, c, 2.4*rad); q = ragged(e, d, rad, .12); up = r.random() < .35; k = 1-step(.65*rad, 1.25*rad, q); M[s] = M[s]*(1-k)+k*r.uniform(.42, .85); B[s] += .25*k*up; D[s] += k*(.35 if up else .02)*np.sqrt(np.clip(1-(q/(1.25*rad))**2, 0, 1))
    for i, j, c in at(G(4.6, 1.6, 1.8, 2.0)+.5*G(3, 7, 3, 1.5)+.4*step(-7, -9, Y)*front, w.get('p', 0), .18): # small raised papules of darker skin
        rad = .042*np.exp(r.normal(0, .35)); s, d, e = near(i, j, c, 2.2*rad); k = np.clip(1-(d/(1.35*rad))**2, 0, 1); M[s] += .42*step(0, .5, k); D[s] += .22*np.sqrt(k)
    spotty = (G(3.8, -2.4, 2.0, 2.4)+.7*G(1.4, 7.4, 3.2, 1.6)+.8*G(.6, -6.0, 1.7, 1.0)+.35*G(0, .8, 1.0, 1.5)+.25*G(5.4, -6, 1.5, 1.5))*all_*np.clip(uneven, .3, 2)
    dark = name in ('Nell', 'Ruth', 'Alma', 'Omar', 'Eli')
    for i, j, c in at(spotty, w.get('mark', 0), .12): # left by acne: brown on dark skin, pink on light skin
        rad = .085*np.exp(r.normal(0, .35)); s, d, e = near(i, j, c, 2.6*rad); k = 1-step(.3*rad, 1.6*rad, ragged(e, d, rad, .2)); v = r.uniform(.4, 1); M[s] += (.20 if dark else .05)*k*v; B[s] += (.18 if dark else .38)*k*v
    for i, j, c in at(spotty, w.get('acne', 0), .22): # inflamed now: red halo, a dome, sometimes a pale head
        rad = .14*np.exp(r.normal(0, .35)); s, d, e = near(i, j, c, 3.2*rad); B[s] += .95*np.exp(-(ragged(e, d, rad, .15)/(1.15*rad))**2); D[s] += r.uniform(.16, .36)*np.exp(-(d/(.8*rad))**2)
        if r.random() < .4: k = 1-step(.22*rad, .42*rad, d); B[s] -= 1.1*k; M[s] -= .25*k; D[s] += .06*k
    for i, j, c in at(G(4.0, -2.2, 1.7, 2.2)*all_+.25*spotty, w.get('pit', 0), .10): # scars: narrow deep, box, wide shallow
        t = r.random(); rad, deep, soft = (r.uniform(.035, .065), r.uniform(.28, .48), .6) if t < .5 else (r.uniform(.09, .16), r.uniform(.20, .34), .35) if t < .75 else (r.uniform(.18, .34), r.uniform(.16, .28), 1.); s, d, e = near(i, j, c, 2.4*rad); q = ragged(e, d, rad, .22); k = 1-step(rad*(1-.95*soft), rad*(1+.75*soft), q); D[s] -= .75*deep*k; D[s] += .02*deep*np.exp(-((q-1.5*rad)/(.35*rad))**2); B[s] += .07*k; M[s] -= .03*k
    for i, j, c in at(G(2.4, -7, 3.2, 1.6)*front+step(-7.2, -9, Y)*step(-12, -10, Y)*front, w.get('bump', 0), .12): # razor bumps
        rad = .048*np.exp(r.normal(0, .25)); s, d, e = near(i, j, c, 2.6*rad); k = np.exp(-(d/rad)**2); D[s] += .17*k; M[s] += .16*k; B[s] += .22*k
    V = np.zeros((H, H), 'f4') # broken veins: thin branching walks
    for i, j, c in at(G(3.9, -.4, 1.5, 1.4)*front+.8*G(1.6, -.6, .4, .9)*front+.5*G(0, .3, .9, 1.0)*front, w.get('vein', 0)):
        t = r.uniform(0, 6.28); y, x_ = float(i), float(j); amp = r.uniform(.3, .8)
        for k in range(int(r.uniform(14, 46))):
            t += r.normal(0, .34); y += np.sin(t)*.7; x_ += np.cos(t)*.7; iy, ix = int(y), int(x_)
            if not (1 < iy < H-3 and 1 < ix < H-3): break
            for dy in (0, 1):
                for dx in (0, 1): V[iy+dy, ix+dx] = max(V[iy+dy, ix+dx], amp*(1-abs(y-iy-dy))*(1-abs(x_-ix-dx))*1.5)
    B += np.clip(gaussian_filter(V, .6)*.6, 0, .35)*free
    B = np.maximum(B, -.12+.4*(B+.12)); k = np.where(lips, .3, 1)*edge; M *= k; B *= np.where(lips, .35, 1)*edge; D *= edge
    im = np.stack([.5+.5*M, .5+.5*B, .5+D], 2); Image.fromarray(np.rint(np.clip(im, 0, 1)*255).astype('u1')).save(OUT/f'{name.lower()}-skin.jpg', quality=90, subsampling=0); print(name, (OUT/f'{name.lower()}-skin.jpg').stat().st_size, 'height mm %.2f %.2f' % (D.min(), D.max()))

def zones(P):
    X, Y, Z = P[..., 0], P[..., 1], P[..., 2]; a = abs(X); front = step(3, 7, Z); G = lambda cx, cy, ax, ay: np.exp(-((a-cx)/ax)**2-((Y-cy)/ay)**2); U = np.broadcast_to((np.arange(H)+.5)/H, (H, H)); edge = step(.0, .05, np.minimum(U, 1-U)); r = np.random.default_rng(9)
    oil = .30+.45*G(0, 7.2, 3.6, 2.2)*front+.62*G(0, .6, 1.5, 3.0)*step(9, 11, Z)+.35*G(0, -6.2, 1.6, 1.1)*front+.12*G(3.8, .6, 1.6, 1.2)*front-.12*G(4.8, -3, 1.8, 2)*front+.05*noise(18, r)*edge; oil = .3+(oil-.3)*edge
    pore = .16+.62*G(0, .0, 1.7, 1.4)*step(9, 11, Z)+.55*G(2.6, -.3, 1.6, 1.7)*front+.30*G(0, 7.2, 3.4, 2)*front+.38*G(0, -6.2, 1.8, 1.1)*front; pore = .16+(pore-.16)*edge
    eye = np.hypot((a-3.1)/2.0, (Y-3.5)/1.2); pore *= step(.9, 1.4, eye); oil *= .55+.45*step(.9, 1.5, eye)
    ears = step(6.7, 7.5, a)*step(-3, -1.6, Y)*(1-step(6, 7, Y))*(1-step(4, 5.4, Z)); flush = .10+.75*G(4.2, -.4, 1.9, 1.7)*front+.85*G(0, -.2, 1.3, 1.1)*step(10, 11.6, Z)+.35*G(0, 7.5, 4, 2)*front+.3*G(0, -6.4, 1.5, 1)*front; flush = .10+(flush-.10)*edge; flush = np.maximum(flush, .9*ears)
    im = Image.fromarray(np.rint(np.clip(np.stack([oil, pore, flush], 2), 0, 1)*255).astype('u1')).resize((512, 512), Image.LANCZOS); im.save(OUT/'zones.jpg', quality=88, subsampling=0); print('zones', (OUT/'zones.jpg').stat().st_size)

def points(z):
    """Thickness: way through the flesh from each point, straight in and at 25 degrees to four sides, in 0.1 mm. Softness: cheek, under the chin, lips."""
    x, F = z['neutral'][:14062], z['F']; T = face.tris(F[F.max(1) < 14062]); T = T[T.max(1) < 11248]; e1, e2 = x[T[:, 1]]-x[T[:, 0]], x[T[:, 2]]-x[T[:, 0]]; c = np.cross(e1, e2); N = np.zeros_like(x)
    for k in range(3): np.add.at(N, T[:, k], c)
    N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; n = 11248; far = np.full((5, n), 25., 'f4'); mid = x[T].mean(1); size = np.linalg.norm(x[T]-mid[:, None], axis=2).max(1); E1, E2, A = e1.astype('f4'), e2.astype('f4'), x[T[:, 0]].astype('f4')
    side = np.cross(N, [.3, 1, .2]); side /= np.maximum(np.linalg.norm(side, axis=1), 1e-9)[:, None]; up = np.cross(N, side)
    for q in range(5):
        d = -N[:n]*(1 if q == 0 else np.cos(.44))+(0 if q == 0 else np.sin(.44)*(side[:n]*np.cos(q*1.571)+up[:n]*np.sin(q*1.571)))
        for i in range(n):
            o = x[i]; k = np.where(np.linalg.norm(mid-o-d[i]*np.clip((mid-o)@d[i], 0, 2.6)[:, None], axis=1) < size+.02)[0]; h = np.cross(d[i], E2[k]); det = (E1[k]*h).sum(1); ok = abs(det) > 1e-9; inv = 1/np.where(ok, det, 1); s_ = o-A[k]; u = (s_*h).sum(1)*inv; g = np.cross(s_, E1[k]); v = (g@d[i])*inv; t = (E2[k]*g).sum(1)*inv; t = t[ok & (u >= -.001) & (v >= -.001) & (u+v <= 1.001) & (t > .04)]
            if len(t): far[q, i] = min(25, t.min()*10)
    thick = np.full(14062, 25.); thick[:n] = np.exp(np.log(np.maximum(far, .5)).mean(0)); a = abs(x[:, 0]); Y, Z = x[:, 1], x[:, 2]; W = np.r_[T[:, :2], T[:, 1:], T[:, [0, 2]]]; s_, w_ = thick.copy(), np.ones(14062)
    for _ in range(2):
        s_, w_ = thick*2, np.full(14062, 2.); np.add.at(s_, W[:, 0], thick[W[:, 1]]); np.add.at(s_, W[:, 1], thick[W[:, 0]]); np.add.at(w_, W[:, 0], 1); np.add.at(w_, W[:, 1], 1); thick = s_/w_
    G = lambda cx, cy, ax, ay: np.exp(-((a-cx)/ax)**2-((Y-cy)/ay)**2); f = step(1, 5, Z); cheek = G(4.0, -3.0, 2.3, 2.6)*f; chin = np.exp(-(a/2.6)**2-((Y+8.6)/1.6)**2)*step(1, 4, Z)*(1-step(9.5, 11, Z)); lip = np.exp(-(a/2.0)**2-((Y+3.5)/1.0)**2)*step(9, 10.5, Z)
    P = face.Pack(); P.put('info', np.rint(np.c_[np.clip(thick*10, 0, 255), 255*cheek, 255*chin, 255*lip]).astype('u1')); P.write(OUT/'skin.bin'); print('thickness mm: ear, nose wing, cheek', [round(float(np.percentile(thick[:n][m], 20)), 1) for m in ((a[:n] > 7.4) & (Y[:n] > -1) & (Y[:n] < 5) & (Z[:n] < 2.5), (abs(a[:n]-1.6) < .25) & (abs(Y[:n]+.4) < .4) & (Z[:n] > 9), (abs(a[:n]-4.2) < .5) & (abs(Y[:n]+1) < .5) & (Z[:n] > 6))])

if __name__ == '__main__':
    z = face.load(sys.argv[1]); P = plan(z); todo = sys.argv[2:] or [*WHO, 'zones', 'points']
    for k in todo: zones(P) if k == 'zones' else points(z) if k == 'points' else paint(k, P, WHO[k])
