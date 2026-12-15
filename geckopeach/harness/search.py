"""Black-box optimisers for the tuning harness (no gradients), in the unit cube: each knob range maps to 0..1.
All have ask(gen, rng) -> (zs, labels) and tell(zs, labels, scores) (lower is better; None = rejected by the safety
gate), a mean() (the point to adopt), and to_state()/from_state() so a run can stop and resume from state.json.
  es     group-relative evolution strategy (as tools/tune.py): antithetic pairs around the mean, scores turned into
         advantages relative to the group (mean and std of the group: the GRPO baseline), mean moves along the
         advantage-weighted perturbations. The unperturbed mean is scored too ('mu'), not used in the update.
  cma    CMA-ES (pip cma), bounds [0, 1]; the CMA mean is scored as 'mu'.
  random random search: uniform in a box of half-width sigma around the incumbent; the incumbent moves to the
         best candidate if it beats the incumbent's score on the same minibatch.
  coord  coordinate search: incumbent +- step on one knob per candidate pair, cycling through knobs; the step
         halves after a sweep with no improvement.
Rejected candidates are ranked worst (es, cma: worst score of the group + 1)."""
import base64, pickle
import numpy as np


def _fill(scores):
    ok = [s for s in scores if s is not None]
    worst = (max(ok) if ok else 1.0) + 1.0
    return np.array([worst if s is None else s for s in scores], float)


class ES:
    def __init__(self, z0, sc):
        self.mu, self.sigma, self.sc = np.array(z0, float), sc['sigma'], sc

    def ask(self, gen, rng):
        d = len(self.mu)
        eps = rng.standard_normal((self.sc['group'] // 2, d))
        eps = np.concatenate([eps, -eps])
        return [self.mu.copy()] + [np.clip(self.mu + self.sigma * e, 0, 1) for e in eps], \
            ['mu'] + [f'c{i}' for i in range(len(eps))]

    def tell(self, zs, labels, scores):
        s = _fill(scores[1:])
        eps = (np.array(zs[1:]) - self.mu) / self.sigma  # clipped perturbations, as tools/tune.py uses after clip
        r = -s
        adv = (r - r.mean()) / (r.std() + 1e-6)
        self.mu = np.clip(self.mu + self.sc['lr'] * (adv[:, None] * eps).mean(0), 0, 1)
        self.sigma = max(self.sc['sigma_min'], self.sigma * self.sc['sigma_decay'])

    def mean(self):
        return self.mu

    def to_state(self):
        return {'mu': self.mu.tolist(), 'sigma': self.sigma}

    def from_state(self, st):
        self.mu, self.sigma = np.array(st['mu']), st['sigma']


class CMA:
    def __init__(self, z0, sc, seed=1):
        import cma
        self.sc = sc
        self.es = cma.CMAEvolutionStrategy(list(z0), sc['sigma'], {'bounds': [0, 1], 'popsize': sc['group'],
                                                                  'seed': seed, 'verbose': -9})
        self.pending = None

    def ask(self, gen, rng):
        xs = self.es.ask()
        return [np.array(self.es.mean)] + [np.array(x) for x in xs], ['mu'] + [f'c{i}' for i in range(len(xs))]

    def tell(self, zs, labels, scores):
        self.es.tell([list(z) for z in zs[1:]], list(_fill(scores[1:])))

    def mean(self):
        return np.clip(np.array(self.es.mean), 0, 1)

    def to_state(self):
        return {'pickle': base64.b64encode(pickle.dumps(self.es)).decode()}

    def from_state(self, st):
        self.es = pickle.loads(base64.b64decode(st['pickle']))


class Random:
    """Also the base of coord: an incumbent that moves only on a better score in the same generation."""

    def __init__(self, z0, sc):
        self.inc, self.sigma, self.sc = np.array(z0, float), sc['sigma'], sc

    def ask(self, gen, rng):
        n = self.sc['group']
        return [self.inc.copy()] + [np.clip(self.inc + rng.uniform(-self.sigma, self.sigma, len(self.inc)), 0, 1)
                                    for _ in range(n)], ['mu'] + [f'c{i}' for i in range(n)]

    def tell(self, zs, labels, scores):
        s = _fill(scores)
        i = int(np.argmin(s))
        if i > 0 and scores[i] is not None and s[i] < s[0]:
            self.inc = np.array(zs[i])
        self.sigma = max(self.sc['sigma_min'], self.sigma * self.sc['sigma_decay'])

    def mean(self):
        return self.inc

    def to_state(self):
        return {'inc': self.inc.tolist(), 'sigma': self.sigma}

    def from_state(self, st):
        self.inc, self.sigma = np.array(st['inc']), st['sigma']


class Coord(Random):
    def __init__(self, z0, sc):
        super().__init__(z0, sc)
        self.step, self.next, self.improved = sc['step'], 0, False

    def ask(self, gen, rng):
        d = len(self.inc)
        zs, labels = [self.inc.copy()], ['mu']
        for k in range(max(1, self.sc['group'] // 2)):
            i = (self.next + k) % d
            for sgn in (1, -1):
                z = self.inc.copy(); z[i] = np.clip(z[i] + sgn * self.step, 0, 1)
                zs.append(z); labels.append(f'k{i}{"+" if sgn > 0 else "-"}')
        return zs, labels

    def tell(self, zs, labels, scores):
        before = self.inc.copy()
        Random.tell(self, zs, labels, scores)
        self.sigma = self.sc['sigma']
        self.improved |= not np.array_equal(before, self.inc)
        d = len(self.inc)
        self.next += max(1, self.sc['group'] // 2)
        if self.next >= d:
            self.next %= d
            if not self.improved:
                self.step /= 2
            self.improved = False

    def to_state(self):
        return {'inc': self.inc.tolist(), 'step': self.step, 'next': self.next, 'improved': self.improved}

    def from_state(self, st):
        self.inc, self.step, self.next, self.improved = np.array(st['inc']), st['step'], st['next'], st['improved']


def make(method, z0, sc, seed):
    return {'es': lambda: ES(z0, sc), 'cma': lambda: CMA(z0, sc, seed), 'random': lambda: Random(z0, sc),
            'coord': lambda: Coord(z0, sc)}[method]()
