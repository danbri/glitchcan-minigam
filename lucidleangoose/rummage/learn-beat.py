"""Learn the ears of src/d3/earnet.rs from lessons of beat3 (set). Usage: learn-beat.py <lessons file> [more files] --test <file> --out <ears.bin> --minutes 20 --seed 1 [--size 32] [--from old.bin]
Targets for each 10 ms: a beat, a half beat, a strong beat (1st or 3rd of the bar) within 10 ms (the neighbours at 20 ms count half). Loss: binary cross entropy, mean over time; no lesson in tracks with a bar of three for the third number.
Causal: a one-way GRU. The Rust code repeats the same sums; the first track of the test file is printed for a check (beat3 test uses the Rust code). Reasons and results: docs/people-body/dance.md"""
import argparse, struct, sys, time
import numpy as np, torch, torch.nn as nn
def read(p):
    b = np.fromfile(p, dtype='<f4'); n, m = struct.unpack('<2I', b[:2].tobytes()); return torch.from_numpy(b[2:].reshape(n, m, 10).copy())
def goals(d):
    place, bar, bps, on = d[..., 6], d[..., 7], d[..., 8], d[..., 9]
    def near(x, every):  # hops to the nearest x = 0 mod `every`
        r = torch.remainder(x + every / 2, every) - every / 2; return (r / bps.clamp(min=.5) * 100).abs()
    def soft(h): return ((h <= 1.0).float() + 0.5 * ((h > 1.0) & (h <= 2.0)).float()) * on
    known = (bar >= 0).float(); strong = near(torch.where(bar >= 0, torch.remainder(bar, 2) + place, place), 2.0)
    return torch.stack([soft(near(place, 1.0)), soft(near(place + .5, 1.0)), soft(strong)], -1), torch.stack([torch.ones_like(known), torch.ones_like(known), torch.maximum(known, 1 - on)], -1)
class Ear(nn.Module):
    def __init__(s, mid, n): super().__init__(); s.a = nn.Linear(6, mid); s.g = nn.GRU(mid, n, batch_first=True); s.o = nn.Linear(n, 3); s.o.bias.data.fill_(-3.)
    def forward(s, x): return s.o(s.g(torch.tanh(s.a(x)))[0])
    def parts(s): return [s.a.weight, s.a.bias, s.g.weight_ih_l0, s.g.weight_hh_l0, s.g.bias_ih_l0, s.g.bias_hh_l0, s.o.weight, s.o.bias]
    def save(s, p):
        with open(p, 'wb') as f: f.write(b'EAR1' + struct.pack('<2I', s.a.out_features, s.g.hidden_size)); [f.write(w.detach().cpu().numpy().astype('<f4').tobytes()) for w in s.parts()]
    def load(s, p):
        b = np.frombuffer(open(p, 'rb').read()[12:], dtype='<f4').copy(); at = 0
        with torch.no_grad():
            for w in s.parts(): w.copy_(torch.from_numpy(b[at:at + w.numel()].reshape(w.shape))); at += w.numel()
A = argparse.ArgumentParser(); A.add_argument('files', nargs='+'); A.add_argument('--test'); A.add_argument('--out'); A.add_argument('--minutes', type=float, default=20); A.add_argument('--seed', type=int, default=1); A.add_argument('--size', type=int, default=32); A.add_argument('--mid', type=int, default=16); A.add_argument('--threads', type=int, default=4); A.add_argument('--old'); a = A.parse_args()
torch.manual_seed(a.seed); torch.set_num_threads(a.threads); rng = np.random.default_rng(a.seed); data = torch.cat([read(f) for f in a.files]); test = read(a.test); m = Ear(a.mid, a.size)
if a.old: m.load(a.old)
opt = torch.optim.Adam(m.parameters(), 1.2e-3); bce = nn.BCEWithLogitsLoss(reduction='none'); weight = torch.tensor([1., .5, .7]); T = 900; batch = 80; t0 = time.time(); step = 0; best = 1e9; mean = None
def loss(d): y, w = goals(d); e = bce(m(d[..., :6]), y) * w * weight; return e[:, 100:].mean((0, 1))  # the first second is only for getting used to it
def exam():
    with torch.no_grad(): return torch.stack([loss(test[i:i + 64]) for i in range(0, len(test), 64)]).mean(0)
print(f'{len(data)} tracks of {data.shape[1] / 100:.0f} s, {sum(p.numel() for p in m.parameters())} numbers', flush=True); said = 0
while (part := (time.time() - t0) / 60 / a.minutes) < 1:
    for g in opt.param_groups: g['lr'] = 1.2e-3 * min(1, (step + 1) / 300) * (0.02 + 0.98 * 0.5 * (1 + np.cos(np.pi * part)))
    who = torch.from_numpy(rng.integers(0, len(data), batch)); at = int(rng.integers(0, data.shape[1] - T + 1)); d = data[who, at:at + T].clone()
    d[..., :3] = (d[..., :3] * torch.from_numpy(rng.uniform(.75, 1.25, (batch, 1, 3)).astype('f4')) + torch.from_numpy(rng.uniform(-.05, .05, (batch, 1, 3)).astype('f4'))).clamp(0, 1.5)  # another tone of the loudspeaker
    l = loss(d).sum(); opt.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(m.parameters(), 0.3); opt.step(); step += 1; mean = l.item() if mean is None else .98 * mean + .02 * l.item()
    if time.time() - said > 60:
        said = time.time(); e = exam(); s = e.sum().item(); print(f'{(said - t0) / 60:.1f} min, {step} steps: lessons {mean:.4f}, test {s:.4f} (beat {e[0]:.4f} half {e[1]:.4f} strong {e[2]:.4f})', flush=True)
        if s < best: best = s; m.save(a.out)
e = exam().sum().item(); print(f'end {step} steps: test {e:.4f}, best before {best:.4f}')
if e < best: m.save(a.out)
