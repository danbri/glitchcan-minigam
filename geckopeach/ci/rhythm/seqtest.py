"""The page's SeqNet and train.py's gru_fwd give the same numbers.   python3 seqtest.py <rows folder> <timing.json>"""
import sys, json, glob, subprocess, os, re, numpy as np
rows, tf = sys.argv[1:3]; H = os.path.dirname(os.path.abspath(__file__)); src = open(H + '/train.py').read(); ns = {}; import jax, jax.numpy as jnp
from importlib.util import spec_from_file_location as sp, module_from_spec as mo
q = sp('ptrain', H + '/../../research/natural-20261222/pros/train.py'); PT = mo(q); q.loader.exec_module(PT); a = src.index('def gru_fwd'); exec(src[a:src.index('def fit(')], dict(jax=jax, jnp=jnp), ns); fwd = ns['gru_fwd']
q = json.load(open(tf))['dur']; w = {k: jnp.asarray(PT.unquant(v) if isinstance(v, dict) else v, jnp.float32) for k, v in q[0].items()}; z = np.load(sorted(glob.glob(rows + '/*.dur.npz'))[0]); m = z['s'] == 0; X = z['x'][m] / 240.; y = np.asarray(fwd(w, jnp.asarray(np.r_[X, X[:3] * 0][None], jnp.float32), jnp.asarray(np.r_[np.ones(len(X)), np.zeros(3)][None], jnp.float32)))[0, :len(X), 0]
js = "import{Prosody}from'%s';import{readFileSync}from'node:fs';const P=new Prosody(JSON.parse(readFileSync('%s')));const X=JSON.parse(readFileSync(0));console.log(JSON.stringify(P.dur.all(X).map(v=>v[0])))" % (H + '/../../src/prosody.js', os.path.abspath(tf))
o = np.array(json.loads(subprocess.run(['node', '--input-type=module', '-e', js], input=json.dumps(X.tolist()), capture_output=True, text=True, check=True).stdout)); d = np.abs(o - y).max(); print('largest difference %.2g of %.2g' % (d, np.abs(y).max())); sys.exit(d > 1e-4)
