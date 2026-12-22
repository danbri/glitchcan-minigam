"""[Copy from branch wip/geckopeach-loss, 25b45651.] Paired statistics over sentences: corpus ratio (sum of numerators / sum of denominators), 4000 bootstrap draws."""
import numpy as np
def paired(na, nb, w, B=4000, seed=0):
    na, nb, w = (np.asarray(x, float) for x in (na, nb, w))
    d = (nb.sum() - na.sum()) / w.sum()
    ix = np.random.default_rng(seed).integers(0, len(w), (B, len(w)))
    se = ((nb[ix].sum(1) - na[ix].sum(1)) / w[ix].sum(1)).std(ddof=1)
    return d, se, (d / se if se > 0 else 0.0)
