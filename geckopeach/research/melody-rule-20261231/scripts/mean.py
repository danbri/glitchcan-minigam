"""The mean of many drawings of the network n (no chance, but another mean).   python3 mean.py <net.pkl> <table prefix> <out.npy> <number of drawings>
It is draw.py with the mean in place of one drawing; the next sentence of a paragraph hears this mean."""
import inspect, pickle, sys, numpy as np, draw
s = inspect.getsource(draw.melodies); a = 'y = Y[o, np.arange(len(x))]'; assert s.count(a) == 1; exec(s.replace(a, 'y = Y.mean(0)').replace('def melodies', 'def means'), draw.__dict__)
D = draw.Data(sys.argv[2]); y = draw.means(pickle.load(open(sys.argv[1], 'rb')), D, N=int(sys.argv[4])); np.save(sys.argv[3], y.astype(np.float32)); print(sys.argv[3], y.shape, 'SD %.2f' % y.std(), 'of the readers %.2f' % D.T.y[D.T.o > 0].std())
